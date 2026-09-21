import pool from "../config/database.js";

/*
|--------------------------------------------------------------------------
| Allowed notification types
|--------------------------------------------------------------------------
*/

const NOTIFICATION_TYPES = new Set([
  "task_assigned",
  "task_updated",
  "task_completed",
  "task_overdue",
  "document_uploaded",
  "expense_created",
  "expense_updated",
  "calendar_event",
  "project_update",
  "member_added",
  "member_removed",
  "budget_warning",
  "report_generated",
  "system",
]);


/*
|--------------------------------------------------------------------------
| Normalize pagination
|--------------------------------------------------------------------------
*/

function normalizeLimit(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return 20;
  }

  return Math.min(
    Math.max(Math.trunc(number), 1),
    100
  );
}

function normalizeOffset(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return 0;
  }

  return Math.max(
    Math.trunc(number),
    0
  );
}


/*
|--------------------------------------------------------------------------
| Validate notification type
|--------------------------------------------------------------------------
*/

function validateNotificationType(
  notificationType
) {
  if (
    !NOTIFICATION_TYPES.has(
      notificationType
    )
  ) {
    const error = new Error(
      "Invalid notification type."
    );

    error.statusCode = 400;

    throw error;
  }
}


/*
|--------------------------------------------------------------------------
| Verify recipient belongs to company
|--------------------------------------------------------------------------
*/

async function verifyRecipient(
  recipientId,
  companyId
) {
  const result = await pool.query(
    `
      SELECT id
      FROM users
      WHERE id = $1
        AND id IN (
          SELECT user_id
          FROM company_members
          WHERE company_id = $2
        )
      LIMIT 1
    `,
    [
      recipientId,
      companyId,
    ]
  );

  if (!result.rows[0]) {
    const error = new Error(
      "Notification recipient does not belong to this company."
    );

    error.statusCode = 400;

    throw error;
  }

  return result.rows[0];
}


/*
|--------------------------------------------------------------------------
| Verify project belongs to company
|--------------------------------------------------------------------------
*/

async function verifyProject(
  projectId,
  companyId
) {
  if (!projectId) {
    return null;
  }

  const result = await pool.query(
    `
      SELECT id
      FROM projects
      WHERE id = $1
        AND company_id = $2
      LIMIT 1
    `,
    [
      projectId,
      companyId,
    ]
  );

  if (!result.rows[0]) {
    const error = new Error(
      "Project not found."
    );

    error.statusCode = 404;

    throw error;
  }

  return result.rows[0];
}


/*
|--------------------------------------------------------------------------
| Verify activity belongs to company
|--------------------------------------------------------------------------
*/

async function verifyActivity(
  activityId,
  companyId
) {
  if (!activityId) {
    return null;
  }

  const result = await pool.query(
    `
      SELECT id
      FROM activity_logs
      WHERE id = $1
        AND company_id = $2
      LIMIT 1
    `,
    [
      activityId,
      companyId,
    ]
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


/*
|--------------------------------------------------------------------------
| CREATE NOTIFICATION
|--------------------------------------------------------------------------
*/

export async function createNotification({
  companyId,
  recipientId,
  projectId = null,
  activityId = null,
  notificationType,
  title,
  message,
  metadata = {},
}) {
  if (!companyId) {
    const error = new Error(
      "Company ID is required."
    );

    error.statusCode = 400;

    throw error;
  }

  if (!recipientId) {
    const error = new Error(
      "Recipient ID is required."
    );

    error.statusCode = 400;

    throw error;
  }

  if (!notificationType) {
    const error = new Error(
      "Notification type is required."
    );

    error.statusCode = 400;

    throw error;
  }

  if (!title?.trim()) {
    const error = new Error(
      "Notification title is required."
    );

    error.statusCode = 400;

    throw error;
  }

  if (!message?.trim()) {
    const error = new Error(
      "Notification message is required."
    );

    error.statusCode = 400;

    throw error;
  }

  validateNotificationType(
    notificationType
  );

  await verifyRecipient(
    recipientId,
    companyId
  );

  await verifyProject(
    projectId,
    companyId
  );

  await verifyActivity(
    activityId,
    companyId
  );

  const safeMetadata =
    metadata &&
    typeof metadata === "object" &&
    !Array.isArray(metadata)
      ? metadata
      : {};

  const result = await pool.query(
    `
      INSERT INTO notifications (
        company_id,
        recipient_id,
        project_id,
        activity_id,
        notification_type,
        title,
        message,
        metadata
      )

      VALUES (
        $1,
        $2,
        $3,
        $4,
        $5,
        $6,
        $7,
        $8::jsonb
      )

      RETURNING
        id,
        company_id,
        recipient_id,
        project_id,
        activity_id,
        notification_type,
        title,
        message,
        metadata,
        is_read,
        read_at,
        created_at
    `,
    [
      companyId,
      recipientId,
      projectId,
      activityId,
      notificationType,
      title.trim(),
      message.trim(),
      JSON.stringify(safeMetadata),
    ]
  );

  return result.rows[0];
}


/*
|--------------------------------------------------------------------------
| GET COMPANY NOTIFICATIONS FOR USER
|--------------------------------------------------------------------------
*/

export async function getNotifications(
  companyId,
  recipientId,
  {
    limit = 20,
    offset = 0,
    unreadOnly = false,
  } = {}
) {
  const safeLimit =
    normalizeLimit(limit);

  const safeOffset =
    normalizeOffset(offset);

  const values = [
    companyId,
    recipientId,
  ];

  let parameterIndex = 3;

  let query = `
    SELECT
      n.id,
      n.company_id,
      n.recipient_id,
      n.project_id,
      n.activity_id,
      n.notification_type,
      n.title,
      n.message,
      n.metadata,
      n.is_read,
      n.read_at,
      n.created_at,

      p.name AS project_name,
      p.project_code

    FROM notifications n

    LEFT JOIN projects p
      ON p.id = n.project_id
      AND p.company_id = n.company_id

    WHERE n.company_id = $1
      AND n.recipient_id = $2
  `;

  if (unreadOnly) {
    query += `
      AND n.is_read = FALSE
    `;
  }

  query += `
    ORDER BY n.created_at DESC

    LIMIT $${parameterIndex}
  `;

  values.push(
    safeLimit
  );

  parameterIndex++;

  query += `
    OFFSET $${parameterIndex}
  `;

  values.push(
    safeOffset
  );

  const result =
    await pool.query(
      query,
      values
    );

  return result.rows;
}


/*
|--------------------------------------------------------------------------
| GET UNREAD COUNT
|--------------------------------------------------------------------------
*/

export async function getUnreadNotificationCount(
  companyId,
  recipientId
) {
  const result =
    await pool.query(
      `
        SELECT
          COUNT(*)::int AS unread_count

        FROM notifications

        WHERE company_id = $1
          AND recipient_id = $2
          AND is_read = FALSE
      `,
      [
        companyId,
        recipientId,
      ]
    );

  return result.rows[0]
    .unread_count;
}


/*
|--------------------------------------------------------------------------
| GET SINGLE NOTIFICATION
|--------------------------------------------------------------------------
*/

export async function getNotificationById(
  notificationId,
  companyId,
  recipientId
) {
  const result =
    await pool.query(
      `
        SELECT
          n.id,
          n.company_id,
          n.recipient_id,
          n.project_id,
          n.activity_id,
          n.notification_type,
          n.title,
          n.message,
          n.metadata,
          n.is_read,
          n.read_at,
          n.created_at,

          p.name AS project_name,
          p.project_code

        FROM notifications n

        LEFT JOIN projects p
          ON p.id = n.project_id
          AND p.company_id = n.company_id

        WHERE n.id = $1
          AND n.company_id = $2
          AND n.recipient_id = $3

        LIMIT 1
      `,
      [
        notificationId,
        companyId,
        recipientId,
      ]
    );

  if (!result.rows[0]) {
    const error = new Error(
      "Notification not found."
    );

    error.statusCode = 404;

    throw error;
  }

  return result.rows[0];
}


/*
|--------------------------------------------------------------------------
| MARK ONE AS READ
|--------------------------------------------------------------------------
*/

export async function markNotificationAsRead(
  notificationId,
  companyId,
  recipientId
) {
  const result =
    await pool.query(
      `
        UPDATE notifications

        SET
          is_read = TRUE,
          read_at = COALESCE(
            read_at,
            NOW()
          )

        WHERE id = $1
          AND company_id = $2
          AND recipient_id = $3

        RETURNING
          id,
          company_id,
          recipient_id,
          project_id,
          activity_id,
          notification_type,
          title,
          message,
          metadata,
          is_read,
          read_at,
          created_at
      `,
      [
        notificationId,
        companyId,
        recipientId,
      ]
    );

  if (!result.rows[0]) {
    const error = new Error(
      "Notification not found."
    );

    error.statusCode = 404;

    throw error;
  }

  return result.rows[0];
}


/*
|--------------------------------------------------------------------------
| MARK ALL AS READ
|--------------------------------------------------------------------------
*/

export async function markAllNotificationsAsRead(
  companyId,
  recipientId
) {
  const result =
    await pool.query(
      `
        UPDATE notifications

        SET
          is_read = TRUE,
          read_at = COALESCE(
            read_at,
            NOW()
          )

        WHERE company_id = $1
          AND recipient_id = $2
          AND is_read = FALSE

        RETURNING id
      `,
      [
        companyId,
        recipientId,
      ]
    );

  return {
    updated_count:
      result.rowCount,
  };
}


/*
|--------------------------------------------------------------------------
| DELETE NOTIFICATION
|--------------------------------------------------------------------------
*/

export async function deleteNotification(
  notificationId,
  companyId,
  recipientId
) {
  const result =
    await pool.query(
      `
        DELETE FROM notifications

        WHERE id = $1
          AND company_id = $2
          AND recipient_id = $3

        RETURNING
          id,
          title
      `,
      [
        notificationId,
        companyId,
        recipientId,
      ]
    );

  if (!result.rows[0]) {
    const error = new Error(
      "Notification not found."
    );

    error.statusCode = 404;

    throw error;
  }

  return result.rows[0];
}