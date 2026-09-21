import pool from "../config/database.js";

async function verifyProject(projectId, companyId) {
  const result = await pool.query(
    `
    SELECT id
    FROM projects
    WHERE id = $1
      AND company_id = $2
    LIMIT 1
    `,
    [projectId, companyId]
  );

  if (!result.rows[0]) {
    const error = new Error("Project not found.");
    error.statusCode = 404;
    throw error;
  }
}

async function verifyTask(taskId, projectId, companyId) {
  const result = await pool.query(
    `
    SELECT id
    FROM tasks
    WHERE id = $1
      AND project_id = $2
      AND company_id = $3
    LIMIT 1
    `,
    [taskId, projectId, companyId]
  );

  if (!result.rows[0]) {
    const error = new Error("Task not found.");
    error.statusCode = 404;
    throw error;
  }
}

export async function createCalendarEvent({
  companyId,
  projectId,
  taskId,
  createdBy,
  title,
  description,
  eventType,
  startAt,
  endAt,
  allDay,
  location,
  status,
  priority,
}) {
  if (projectId) {
    await verifyProject(projectId, companyId);
  }

  if (taskId) {
    if (!projectId) {
      const error = new Error(
        "projectId is required when taskId is provided."
      );

      error.statusCode = 400;
      throw error;
    }

    await verifyTask(taskId, projectId, companyId);
  }

  const result = await pool.query(
    `
    INSERT INTO calendar_events (
      company_id,
      project_id,
      task_id,
      created_by,
      title,
      description,
      event_type,
      start_at,
      end_at,
      all_day,
      location,
      status,
      priority
    )
    VALUES (
      $1, $2, $3, $4, $5,
      $6, $7, $8, $9, $10,
      $11, $12, $13
    )
    RETURNING *
    `,
    [
      companyId,
      projectId || null,
      taskId || null,
      createdBy,
      title,
      description || null,
      eventType || "other",
      startAt,
      endAt || null,
      allDay ?? false,
      location || null,
      status || "scheduled",
      priority || "normal",
    ]
  );

  return result.rows[0];
}

export async function getCompanyCalendarEvents(
  companyId,
  filters = {}
) {
  const values = [companyId];
  const conditions = ["e.company_id = $1"];

  let parameterIndex = 2;

  if (filters.startAt) {
    conditions.push(
      `e.start_at >= $${parameterIndex}`
    );

    values.push(filters.startAt);
    parameterIndex++;
  }

  if (filters.endAt) {
    conditions.push(
      `e.start_at <= $${parameterIndex}`
    );

    values.push(filters.endAt);
    parameterIndex++;
  }

  if (filters.status) {
    conditions.push(
      `e.status = $${parameterIndex}`
    );

    values.push(filters.status);
    parameterIndex++;
  }

  if (filters.eventType) {
    conditions.push(
      `e.event_type = $${parameterIndex}`
    );

    values.push(filters.eventType);
    parameterIndex++;
  }

  const result = await pool.query(
    `
    SELECT
      e.*,

      u.first_name AS creator_first_name,
      u.last_name AS creator_last_name,
      u.email AS creator_email,

      p.name AS project_name,
      p.project_code,

      t.title AS task_title

    FROM calendar_events e

    INNER JOIN users u
      ON u.id = e.created_by

    LEFT JOIN projects p
      ON p.id = e.project_id

    LEFT JOIN tasks t
      ON t.id = e.task_id

    WHERE ${conditions.join(" AND ")}

    ORDER BY e.start_at ASC, e.created_at ASC
    `,
    values
  );

  return result.rows;
}

export async function getProjectCalendarEvents(
  projectId,
  companyId,
  filters = {}
) {
  await verifyProject(projectId, companyId);

  const values = [projectId, companyId];
  const conditions = [
    "e.project_id = $1",
    "e.company_id = $2",
  ];

  let parameterIndex = 3;

  if (filters.startAt) {
    conditions.push(
      `e.start_at >= $${parameterIndex}`
    );

    values.push(filters.startAt);
    parameterIndex++;
  }

  if (filters.endAt) {
    conditions.push(
      `e.start_at <= $${parameterIndex}`
    );

    values.push(filters.endAt);
    parameterIndex++;
  }

  const result = await pool.query(
    `
    SELECT
      e.*,

      u.first_name AS creator_first_name,
      u.last_name AS creator_last_name,
      u.email AS creator_email,

      p.name AS project_name,
      p.project_code,

      t.title AS task_title

    FROM calendar_events e

    INNER JOIN users u
      ON u.id = e.created_by

    INNER JOIN projects p
      ON p.id = e.project_id

    LEFT JOIN tasks t
      ON t.id = e.task_id

    WHERE ${conditions.join(" AND ")}

    ORDER BY e.start_at ASC, e.created_at ASC
    `,
    values
  );

  return result.rows;
}

export async function getCalendarEventById(
  eventId,
  companyId
) {
  const result = await pool.query(
    `
    SELECT
      e.*,

      u.first_name AS creator_first_name,
      u.last_name AS creator_last_name,
      u.email AS creator_email,

      p.name AS project_name,
      p.project_code,

      t.title AS task_title

    FROM calendar_events e

    INNER JOIN users u
      ON u.id = e.created_by

    LEFT JOIN projects p
      ON p.id = e.project_id

    LEFT JOIN tasks t
      ON t.id = e.task_id

    WHERE e.id = $1
      AND e.company_id = $2

    LIMIT 1
    `,
    [eventId, companyId]
  );

  if (!result.rows[0]) {
    const error = new Error(
      "Calendar event not found."
    );

    error.statusCode = 404;
    throw error;
  }

  return result.rows[0];
}

export async function updateCalendarEvent(
  eventId,
  companyId,
  updates
) {
  if (
    updates.projectId !== undefined &&
    updates.projectId !== null
  ) {
    await verifyProject(
      updates.projectId,
      companyId
    );
  }

  if (
    updates.taskId !== undefined &&
    updates.taskId !== null
  ) {
    if (
      updates.projectId === undefined ||
      updates.projectId === null
    ) {
      const current = await pool.query(
        `
        SELECT project_id
        FROM calendar_events
        WHERE id = $1
          AND company_id = $2
        LIMIT 1
        `,
        [eventId, companyId]
      );

      if (!current.rows[0]) {
        const error = new Error(
          "Calendar event not found."
        );

        error.statusCode = 404;
        throw error;
      }

      await verifyTask(
        updates.taskId,
        current.rows[0].project_id,
        companyId
      );
    } else {
      await verifyTask(
        updates.taskId,
        updates.projectId,
        companyId
      );
    }
  }

  const allowedFields = {
    projectId: "project_id",
    taskId: "task_id",
    title: "title",
    description: "description",
    eventType: "event_type",
    startAt: "start_at",
    endAt: "end_at",
    allDay: "all_day",
    location: "location",
    status: "status",
    priority: "priority",
  };

  const fields = [];
  const values = [];
  let parameterIndex = 1;

  for (const [key, value] of Object.entries(updates)) {
    if (
      allowedFields[key] &&
      value !== undefined
    ) {
      fields.push(
        `${allowedFields[key]} = $${parameterIndex}`
      );

      values.push(value);
      parameterIndex++;
    }
  }

  if (fields.length === 0) {
    const error = new Error(
      "No valid calendar event fields provided for update."
    );

    error.statusCode = 400;
    throw error;
  }

  fields.push("updated_at = NOW()");

  values.push(eventId);
  values.push(companyId);

  const result = await pool.query(
    `
    UPDATE calendar_events
    SET ${fields.join(", ")}
    WHERE id = $${parameterIndex}
      AND company_id = $${parameterIndex + 1}
    RETURNING *
    `,
    values
  );

  if (!result.rows[0]) {
    const error = new Error(
      "Calendar event not found."
    );

    error.statusCode = 404;
    throw error;
  }

  return result.rows[0];
}

export async function deleteCalendarEvent(
  eventId,
  companyId
) {
  const result = await pool.query(
    `
    DELETE FROM calendar_events
    WHERE id = $1
      AND company_id = $2
    RETURNING id, title
    `,
    [eventId, companyId]
  );

  if (!result.rows[0]) {
    const error = new Error(
      "Calendar event not found."
    );

    error.statusCode = 404;
    throw error;
  }

  return result.rows[0];
}

export async function getUpcomingCalendarEvents(
  companyId,
  limit = 10
) {
  const safeLimit = Math.min(
    Math.max(Number(limit) || 10, 1),
    50
  );

  const result = await pool.query(
    `
    SELECT
      e.*,

      p.name AS project_name,
      p.project_code,

      t.title AS task_title

    FROM calendar_events e

    LEFT JOIN projects p
      ON p.id = e.project_id

    LEFT JOIN tasks t
      ON t.id = e.task_id

    WHERE e.company_id = $1
      AND e.status = 'scheduled'
      AND e.start_at >= NOW()

    ORDER BY e.start_at ASC

    LIMIT $2
    `,
    [companyId, safeLimit]
  );

  return result.rows;
}