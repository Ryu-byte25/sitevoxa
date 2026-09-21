import pool from "../config/database.js";
import { generateAccessToken } from "../utils/jwt.js";

function normalizeRole(role) {
  return String(role || "").trim().toLowerCase();
}

export async function listUserCompanies(userId) {
  if (!userId) {
    const error = new Error("User ID is required.");
    error.statusCode = 400;
    throw error;
  }

  const result = await pool.query(
    `
      SELECT
        c.id,
        c.name,
        c.email,
        c.phone,
        c.address,
        c.logo_url,
        cm.id AS company_member_id,
        cm.role_id,
        r.name AS role_name,
        r.description AS role_description,
        cm.joined_at
      FROM company_members cm
      INNER JOIN companies c
        ON c.id = cm.company_id
      INNER JOIN roles r
        ON r.id = cm.role_id
      INNER JOIN users u
        ON u.id = cm.user_id
      WHERE cm.user_id = $1
        AND u.is_active = TRUE
      ORDER BY
        CASE WHEN LOWER(r.name) = 'owner' THEN 0 ELSE 1 END,
        LOWER(c.name) ASC
    `,
    [userId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    logo_url: row.logo_url,
    company_member_id: row.company_member_id,
    role_id: row.role_id,
    role: {
      id: row.role_id,
      name: normalizeRole(row.role_name),
      description: row.role_description,
    },
    joined_at: row.joined_at,
  }));
}

export async function switchCompany({ userId, companyId }) {
  if (!userId || !companyId) {
    const error = new Error("User and company are required.");
    error.statusCode = 400;
    throw error;
  }

  const result = await pool.query(
    `
      SELECT
        u.id AS user_id,
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        u.avatar_url,
        u.is_active,
        c.id AS company_id,
        c.name AS company_name,
        c.email AS company_email,
        c.phone AS company_phone,
        c.address AS company_address,
        c.logo_url,
        cm.id AS company_member_id,
        cm.role_id,
        r.name AS role_name,
        r.description AS role_description
      FROM users u
      INNER JOIN company_members cm
        ON cm.user_id = u.id
      INNER JOIN companies c
        ON c.id = cm.company_id
      INNER JOIN roles r
        ON r.id = cm.role_id
      WHERE u.id = $1
        AND c.id = $2
      LIMIT 1
    `,
    [userId, companyId]
  );

  if (result.rows.length === 0) {
    const error = new Error("You do not have access to this company.");
    error.statusCode = 403;
    error.code = "COMPANY_ACCESS_DENIED";
    throw error;
  }

  const account = result.rows[0];

  if (!account.is_active) {
    const error = new Error("Your account has been deactivated.");
    error.statusCode = 403;
    throw error;
  }

  const role = normalizeRole(account.role_name);

  const token = generateAccessToken({
    userId: account.user_id,
    companyId: account.company_id,
    roleId: account.role_id,
    role,
  });

  return {
    token,
    user: {
      id: account.user_id,
      first_name: account.first_name,
      last_name: account.last_name,
      email: account.email,
      phone: account.phone,
      avatar_url: account.avatar_url,
      is_active: account.is_active,
    },
    company: {
      id: account.company_id,
      name: account.company_name,
      email: account.company_email,
      phone: account.company_phone,
      address: account.company_address,
      logo_url: account.logo_url,
    },
    role: {
      id: account.role_id,
      name: role,
      description: account.role_description,
    },
  };
}

export async function createCompany({
  userId,
  name,
  email,
  phone,
  address,
}) {
  if (!userId) {
    const error = new Error("Authenticated user is required.");
    error.statusCode = 401;
    throw error;
  }

  const companyName = String(name || "").trim();

  if (!companyName) {
    const error = new Error("Company name is required.");
    error.statusCode = 400;
    throw error;
  }

  if (companyName.length > 150) {
    const error = new Error("Company name cannot exceed 150 characters.");
    error.statusCode = 400;
    throw error;
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const ownerRoleResult = await client.query(
      `
        SELECT id, name, description
        FROM roles
        WHERE LOWER(name) = 'owner'
        LIMIT 1
      `
    );

    if (ownerRoleResult.rows.length === 0) {
      const error = new Error("Owner role is not configured.");
      error.statusCode = 500;
      throw error;
    }

    const companyResult = await client.query(
      `
        INSERT INTO companies (
          name,
          email,
          phone,
          address
        )
        VALUES ($1, $2, $3, $4)
        RETURNING id, name, email, phone, address, logo_url, created_at
      `,
      [
        companyName,
        email ? String(email).trim() : null,
        phone ? String(phone).trim() : null,
        address ? String(address).trim() : null,
      ]
    );

    const company = companyResult.rows[0];
    const ownerRole = ownerRoleResult.rows[0];

    await client.query(
      `
        INSERT INTO company_members (
          company_id,
          user_id,
          role_id
        )
        VALUES ($1, $2, $3)
      `,
      [company.id, userId, ownerRole.id]
    );

    const userResult = await client.query(
      `
        SELECT
          id,
          first_name,
          last_name,
          email,
          phone,
          avatar_url,
          is_active
        FROM users
        WHERE id = $1
        LIMIT 1
      `,
      [userId]
    );

    if (userResult.rows.length === 0) {
      const error = new Error("Authenticated user could not be found.");
      error.statusCode = 404;
      throw error;
    }

    const user = userResult.rows[0];

    const token = generateAccessToken({
      userId,
      companyId: company.id,
      roleId: ownerRole.id,
      role: "owner",
    });

    await client.query("COMMIT");

    return {
      token,
      user,
      company,
      role: {
        id: ownerRole.id,
        name: "owner",
        description: ownerRole.description,
      },
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
