import pool from "../config/database.js";

export async function createActivity({
  companyId,
  projectId = null,
  actorId = null,
  activityType,
  entityType = null,
  entityId = null,
  title,
  description = null,
  metadata = {},
}) {
  const result = await pool.query(
    `
    INSERT INTO activity_logs (
      company_id,
      project_id,
      actor_id,
      activity_type,
      entity_type,
      entity_id,
      title,
      description,
      metadata
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *
    `,
    [
      companyId,
      projectId,
      actorId,
      activityType,
      entityType,
      entityId,
      title,
      description,
      metadata,
    ]
  );

  return result.rows[0];
}

export async function getCompanyActivities(
  companyId,
  {
    limit = 20,
    offset = 0,
    activityType = null,
    entityType = null,
  } = {}
) {
  const values = [companyId];

  let query = `
    SELECT
      a.*,

      u.first_name AS actor_first_name,
      u.last_name AS actor_last_name,
      u.email AS actor_email,

      p.name AS project_name,
      p.project_code

    FROM activity_logs a

    LEFT JOIN users u
      ON u.id = a.actor_id

    LEFT JOIN projects p
      ON p.id = a.project_id

    WHERE a.company_id = $1
  `;

  if (activityType) {
    values.push(activityType);
    query += `
      AND a.activity_type = $${values.length}
    `;
  }

  if (entityType) {
    values.push(entityType);
    query += `
      AND a.entity_type = $${values.length}
    `;
  }

  values.push(limit);
  query += `
    ORDER BY a.created_at DESC
    LIMIT $${values.length}
  `;

  values.push(offset);
  query += `
    OFFSET $${values.length}
  `;

  const result = await pool.query(query, values);

  return result.rows;
}

export async function getProjectActivities(
  projectId,
  companyId,
  {
    limit = 20,
    offset = 0,
  } = {}
) {
  const result = await pool.query(
    `
    SELECT
      a.*,

      u.first_name AS actor_first_name,
      u.last_name AS actor_last_name,
      u.email AS actor_email,

      p.name AS project_name,
      p.project_code

    FROM activity_logs a

    LEFT JOIN users u
      ON u.id = a.actor_id

    LEFT JOIN projects p
      ON p.id = a.project_id

    WHERE a.project_id = $1
      AND a.company_id = $2

    ORDER BY a.created_at DESC

    LIMIT $3
    OFFSET $4
    `,
    [
      projectId,
      companyId,
      limit,
      offset,
    ]
  );

  return result.rows;
}

export async function getActivityById(
  activityId,
  companyId
) {
  const result = await pool.query(
    `
    SELECT
      a.*,

      u.first_name AS actor_first_name,
      u.last_name AS actor_last_name,
      u.email AS actor_email,

      p.name AS project_name,
      p.project_code

    FROM activity_logs a

    LEFT JOIN users u
      ON u.id = a.actor_id

    LEFT JOIN projects p
      ON p.id = a.project_id

    WHERE a.id = $1
      AND a.company_id = $2

    LIMIT 1
    `,
    [activityId, companyId]
  );

  if (!result.rows[0]) {
    const error = new Error(
      "Activity not found."
    );

    error.statusCode = 404;

    throw error;
  }

  return result.rows[0];
}

export async function deleteActivity(
  activityId,
  companyId
) {
  const result = await pool.query(
    `
    DELETE FROM activity_logs
    WHERE id = $1
      AND company_id = $2
    RETURNING id, title
    `,
    [activityId, companyId]
  );

  if (!result.rows[0]) {
    const error = new Error(
      "Activity not found."
    );

    error.statusCode = 404;

    throw error;
  }

  return result.rows[0];
}