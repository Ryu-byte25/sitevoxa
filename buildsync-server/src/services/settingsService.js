import bcrypt from "bcryptjs";
import pool from "../config/database.js";

const DEFAULT_NOTIFICATIONS = {
  messages: true,
  projects: true,
  tasks: true,
  documents: true,
  reports: true,
};

const DEFAULT_PREFERENCES = {
  theme: "system",
  language: "English",
  compactMode: false,
};

function cleanString(value, maxLength = 255) {
  if (value === undefined || value === null) return null;
  const valueString = String(value).trim();
  return valueString ? valueString.slice(0, maxLength) : null;
}

function normalizePreferences(value = {}) {
  return {
    ...DEFAULT_PREFERENCES,
    ...(value && typeof value === "object" ? value : {}),
    theme: ["light", "dark", "system"].includes(value?.theme)
      ? value.theme
      : DEFAULT_PREFERENCES.theme,
    language: value?.language === "English" ? "English" : DEFAULT_PREFERENCES.language,
    compactMode: Boolean(value?.compactMode),
  };
}

function normalizeNotifications(value = {}) {
  return Object.keys(DEFAULT_NOTIFICATIONS).reduce((result, key) => {
    result[key] = value?.[key] === undefined
      ? DEFAULT_NOTIFICATIONS[key]
      : Boolean(value[key]);
    return result;
  }, {});
}

async function getAccountQuery(client, userId, companyId) {
  return client.query(
    `
      SELECT
        u.id,
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        u.job_title,
        u.avatar_url,
        u.is_active,
        u.created_at,
        c.id AS company_id,
        c.name AS company_name,
        c.email AS company_email,
        c.phone AS company_phone,
        c.address AS company_address,
        r.id AS role_id,
        r.name AS role_name,
        r.description AS role_description,
        COALESCE(us.preferences, '{}'::jsonb) AS preferences,
        COALESCE(us.notification_preferences, '{}'::jsonb) AS notification_preferences
      FROM users u
      INNER JOIN company_members cm ON cm.user_id = u.id
      INNER JOIN companies c ON c.id = cm.company_id
      INNER JOIN roles r ON r.id = cm.role_id
      LEFT JOIN user_settings us ON us.user_id = u.id
      WHERE u.id = $1 AND c.id = $2
      LIMIT 1
    `,
    [userId, companyId]
  );
}

function toResponse(account) {
  return {
    user: {
      id: account.id,
      first_name: account.first_name,
      last_name: account.last_name,
      email: account.email,
      phone: account.phone,
      job_title: account.job_title,
      avatar_url: account.avatar_url,
      is_active: account.is_active,
      created_at: account.created_at,
    },
    company: {
      id: account.company_id,
      name: account.company_name,
      email: account.company_email,
      phone: account.company_phone,
      address: account.company_address,
    },
    role: {
      id: account.role_id,
      name: String(account.role_name || "").trim().toLowerCase(),
      description: account.role_description,
    },
    preferences: normalizePreferences(account.preferences),
    notifications: normalizeNotifications(account.notification_preferences),
  };
}

export async function getSettings({ userId, companyId }) {
  const result = await getAccountQuery(pool, userId, companyId);
  if (!result.rows.length) {
    const error = new Error("Account settings could not be found.");
    error.statusCode = 404;
    throw error;
  }
  return toResponse(result.rows[0]);
}

export async function updateProfile({ userId, companyId, firstName, lastName, phone, jobTitle }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const first = cleanString(firstName, 100);
    const last = cleanString(lastName, 100);
    if (!first || !last) {
      const error = new Error("First name and last name are required.");
      error.statusCode = 400;
      throw error;
    }

    await client.query(
      `UPDATE users SET first_name = $1, last_name = $2, phone = $3, job_title = $4, updated_at = NOW() WHERE id = $5`,
      [first, last, cleanString(phone, 50), cleanString(jobTitle, 150), userId]
    );

    const result = await getAccountQuery(client, userId, companyId);
    if (!result.rows.length) {
      const error = new Error("Account settings could not be found.");
      error.statusCode = 404;
      throw error;
    }

    await client.query("COMMIT");
    return toResponse(result.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function updateCompany({ userId, companyId, name, email, phone, address }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const membership = await client.query(
      `
        SELECT r.name AS role_name
        FROM company_members cm
        INNER JOIN roles r ON r.id = cm.role_id
        WHERE cm.user_id = $1 AND cm.company_id = $2
        LIMIT 1
      `,
      [userId, companyId]
    );

    const role = String(membership.rows[0]?.role_name || "").trim().toLowerCase();
    if (!["owner", "admin", "administrator"].includes(role)) {
      const error = new Error("You do not have permission to update company settings.");
      error.statusCode = 403;
      throw error;
    }

    const companyName = cleanString(name, 150);
    if (!companyName) {
      const error = new Error("Company name is required.");
      error.statusCode = 400;
      throw error;
    }

    const companyEmail = cleanString(email, 255);
    if (companyEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(companyEmail)) {
      const error = new Error("Please provide a valid company email address.");
      error.statusCode = 400;
      throw error;
    }

    await client.query(
      `UPDATE companies SET name = $1, email = $2, phone = $3, address = $4, updated_at = NOW() WHERE id = $5`,
      [companyName, companyEmail, cleanString(phone, 50), cleanString(address, 1000), companyId]
    );

    const result = await getAccountQuery(client, userId, companyId);
    await client.query("COMMIT");
    return toResponse(result.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function updatePreferences({ userId, theme, language, compactMode }) {
  const preferences = normalizePreferences({ theme, language, compactMode });
  const result = await pool.query(
    `
      INSERT INTO user_settings (user_id, preferences)
      VALUES ($1, $2::jsonb)
      ON CONFLICT (user_id)
      DO UPDATE SET preferences = user_settings.preferences || EXCLUDED.preferences
      RETURNING preferences
    `,
    [userId, JSON.stringify(preferences)]
  );
  return normalizePreferences(result.rows[0]?.preferences);
}

export async function updateNotifications({ userId, notifications }) {
  const normalized = normalizeNotifications(notifications);
  const result = await pool.query(
    `
      INSERT INTO user_settings (user_id, notification_preferences)
      VALUES ($1, $2::jsonb)
      ON CONFLICT (user_id)
      DO UPDATE SET notification_preferences = EXCLUDED.notification_preferences
      RETURNING notification_preferences
    `,
    [userId, JSON.stringify(normalized)]
  );
  return normalizeNotifications(result.rows[0]?.notification_preferences);
}

export async function changePassword({ userId, currentPassword, newPassword }) {
  if (!currentPassword || !newPassword) {
    const error = new Error("Current password and new password are required.");
    error.statusCode = 400;
    throw error;
  }

  if (String(newPassword).length < 8) {
    const error = new Error("New password must be at least 8 characters long.");
    error.statusCode = 400;
    throw error;
  }

  const result = await pool.query(
    `SELECT password_hash FROM users WHERE id = $1 LIMIT 1`,
    [userId]
  );

  if (!result.rows.length) {
    const error = new Error("Account not found.");
    error.statusCode = 404;
    throw error;
  }

  const matches = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
  if (!matches) {
    const error = new Error("Current password is incorrect.");
    error.statusCode = 400;
    throw error;
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await pool.query(
    `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
    [passwordHash, userId]
  );
}
