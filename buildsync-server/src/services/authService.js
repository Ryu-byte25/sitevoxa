import bcrypt from "bcryptjs";

import pool from "../config/database.js";

import {
  generateAccessToken,
} from "../utils/jwt.js";


/* =========================================================
   NORMALIZE ROLE
========================================================= */

function normalizeRole(role) {
  if (!role) {
    return null;
  }

  return String(role)
    .trim()
    .toLowerCase();
}


/* =========================================================
   REGISTER COMPANY OWNER
========================================================= */

export async function registerCompanyOwner({
  companyName,
  companyEmail,
  companyPhone,
  companyAddress,
  firstName,
  lastName,
  email,
  phone,
  password,
}) {
  const client =
    await pool.connect();

  try {
    await client.query(
      "BEGIN"
    );


    /* -------------------------------------------------------
       NORMALIZE INPUT
    ------------------------------------------------------- */

    const normalizedEmail =
      String(email)
        .trim()
        .toLowerCase();


    /* -------------------------------------------------------
       CHECK EXISTING USER
    ------------------------------------------------------- */

    const existingUser =
      await client.query(
        `
          SELECT
            id
          FROM users
          WHERE LOWER(email) = $1
          LIMIT 1
        `,
        [
          normalizedEmail,
        ]
      );


    if (
      existingUser.rows.length >
      0
    ) {
      const error =
        new Error(
          "An account with this email already exists."
        );

      error.statusCode = 409;

      throw error;
    }


    /* -------------------------------------------------------
       HASH PASSWORD
    ------------------------------------------------------- */

    const passwordHash =
      await bcrypt.hash(
        password,
        12
      );


    /* -------------------------------------------------------
       CREATE COMPANY
    ------------------------------------------------------- */

    const companyResult =
      await client.query(
        `
          INSERT INTO companies (
            name,
            email,
            phone,
            address
          )

          VALUES (
            $1,
            $2,
            $3,
            $4
          )

          RETURNING
            id,
            name,
            email,
            phone,
            address,
            created_at
        `,
        [
          String(
            companyName
          ).trim(),

          companyEmail
            ? String(
                companyEmail
              ).trim()
            : null,

          companyPhone
            ? String(
                companyPhone
              ).trim()
            : null,

          companyAddress
            ? String(
                companyAddress
              ).trim()
            : null,
        ]
      );


    const company =
      companyResult.rows[0];


    /* -------------------------------------------------------
       GET OWNER ROLE
    ------------------------------------------------------- */

    const ownerRoleResult =
      await client.query(
        `
          SELECT
            id,
            name,
            description
          FROM roles
          WHERE LOWER(name) = 'owner'
          LIMIT 1
        `
      );


    if (
      ownerRoleResult.rows.length ===
      0
    ) {
      const error =
        new Error(
          "Owner role is not configured."
        );

      error.statusCode = 500;

      throw error;
    }


    const ownerRole =
      ownerRoleResult.rows[0];


    /* -------------------------------------------------------
       CREATE USER
    ------------------------------------------------------- */

    const userResult =
      await client.query(
        `
          INSERT INTO users (
            first_name,
            last_name,
            email,
            phone,
            password_hash
          )

          VALUES (
            $1,
            $2,
            $3,
            $4,
            $5
          )

          RETURNING
            id,
            first_name,
            last_name,
            email,
            phone,
            avatar_url,
            is_active,
            created_at
        `,
        [
          String(
            firstName
          ).trim(),

          String(
            lastName
          ).trim(),

          normalizedEmail,

          phone
            ? String(
                phone
              ).trim()
            : null,

          passwordHash,
        ]
      );


    const user =
      userResult.rows[0];



    /* -------------------------------------------------------
       CREATE COMPANY MEMBER RELATIONSHIP
    ------------------------------------------------------- */

    await client.query(
      `
        INSERT INTO company_members (
          company_id,
          user_id,
          role_id
        )

        VALUES (
          $1,
          $2,
          $3
        )
      `,
      [
        company.id,
        user.id,
        ownerRole.id,
      ]
    );


    await client.query(
      "COMMIT"
    );


    /* -------------------------------------------------------
       RETURN ACCOUNT
    ------------------------------------------------------- */

    return {
      user,

      company,

      role: {
        id:
          ownerRole.id,

        name:
          normalizeRole(
            ownerRole.name
          ),

        description:
          ownerRole.description,
      },
    };
  } catch (error) {
    await client.query(
      "ROLLBACK"
    );

    throw error;
  } finally {
    client.release();
  }
}


/* =========================================================
   LOGIN USER
========================================================= */

export async function loginUser({
  email,
  password,
}) {
  const normalizedEmail =
    String(email)
      .trim()
      .toLowerCase();


  /* -------------------------------------------------------
     FIND USER + COMPANY + ROLE
  ------------------------------------------------------- */

  const result =
    await pool.query(
      `
        SELECT
          u.id,
          u.first_name,
          u.last_name,
          u.email,
          u.phone,
          u.job_title,
          u.avatar_url,
          u.password_hash,
          u.is_active,
          u.created_at,

          c.id AS company_id,
          c.name AS company_name,
          c.email AS company_email,
          c.phone AS company_phone,
          c.address AS company_address,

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

        WHERE LOWER(u.email) = $1

        ORDER BY
          cm.company_id

        LIMIT 1
      `,
      [
        normalizedEmail,
      ]
    );


  /* -------------------------------------------------------
     USER NOT FOUND
  ------------------------------------------------------- */

  if (
    result.rows.length ===
    0
  ) {
    const error =
      new Error(
        "Invalid email or password."
      );

    error.statusCode = 401;

    throw error;
  }


  const account =
    result.rows[0];


  /* -------------------------------------------------------
     ACCOUNT ACTIVE
  ------------------------------------------------------- */

  if (
    !account.is_active
  ) {
    const error =
      new Error(
        "This account has been deactivated."
      );

    error.statusCode = 403;

    throw error;
  }


  /* -------------------------------------------------------
     VERIFY PASSWORD
  ------------------------------------------------------- */

  const passwordMatches =
    await bcrypt.compare(
      password,
      account.password_hash
    );


  if (!passwordMatches) {
    const error =
      new Error(
        "Invalid email or password."
      );

    error.statusCode = 401;

    throw error;
  }


  /* -------------------------------------------------------
     NORMALIZE ROLE
  ------------------------------------------------------- */

  const role =
    normalizeRole(
      account.role_name
    );


  /* -------------------------------------------------------
     GENERATE JWT
  ------------------------------------------------------- */

  const token =
    generateAccessToken({
      userId:
        account.id,

      companyId:
        account.company_id,

      roleId:
        account.role_id,

      role,
    });


  /* -------------------------------------------------------
     RETURN AUTHENTICATED ACCOUNT
  ------------------------------------------------------- */

  return {
    token,

    user: {
      id:
        account.id,

      first_name:
        account.first_name,

      last_name:
        account.last_name,

      email:
        account.email,

      phone:
        account.phone,

      job_title:
        account.job_title,

      avatar_url:
        account.avatar_url,

      is_active:
        account.is_active,

      created_at:
        account.created_at,
    },

    company: {
      id:
        account.company_id,

      name:
        account.company_name,

      email:
        account.company_email,

      phone:
        account.company_phone,

      address:
        account.company_address,
    },

    role: {
      id:
        account.role_id,

      name:
        role,

      description:
        account.role_description,
    },
  };
}