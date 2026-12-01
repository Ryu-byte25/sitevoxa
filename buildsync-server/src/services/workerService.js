import pool from "../config/database.js";


/* =========================================================
   ERROR HELPER
========================================================= */

function createServiceError(
  message,
  statusCode = 500
) {
  const error = new Error(message);

  error.statusCode = statusCode;

  return error;
}


/* =========================================================
   GET WORKER BY ID
========================================================= */

export async function getWorkerById({
  workerId,
  companyId,
}) {
  if (!workerId) {
    throw createServiceError(
      "Worker ID is required.",
      400
    );
  }

  const result = await pool.query(
    `
      SELECT
        w.id,
        w.company_id,
        w.company_member_id,

        w.trade,
        w.employment_status,
        w.availability,
        w.hire_date,
        w.notes,

        w.created_at,
        w.updated_at,

        cm.user_id,

        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        u.avatar_url,
        u.is_active,

        r.id AS role_id,
        r.name AS role_name,
        r.description AS role_description,

        COUNT(
          DISTINCT pm.id
        )::INTEGER AS project_count,

        COUNT(
          DISTINCT CASE
            WHEN p.status NOT IN (
              'completed',
              'cancelled'
            )
            THEN pm.id
          END
        )::INTEGER AS active_project_count,

        COUNT(
          DISTINCT t.id
        )::INTEGER AS task_count

      FROM workers w

      INNER JOIN company_members cm
        ON cm.id = w.company_member_id

      INNER JOIN users u
        ON u.id = cm.user_id

      LEFT JOIN roles r
        ON r.id = cm.role_id

      LEFT JOIN project_members pm
        ON pm.company_member_id = cm.id

      LEFT JOIN projects p
        ON p.id = pm.project_id
        AND p.company_id = w.company_id

      LEFT JOIN tasks t
        ON t.assigned_project_member_id = pm.id

      WHERE w.id = $1
        AND w.company_id = $2

      GROUP BY
        w.id,
        w.company_id,
        w.company_member_id,
        w.trade,
        w.employment_status,
        w.availability,
        w.hire_date,
        w.notes,
        w.created_at,
        w.updated_at,
        cm.user_id,
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        u.avatar_url,
        u.is_active,
        r.id,
        r.name,
        r.description

      LIMIT 1
    `,
    [
      workerId,
      companyId,
    ]
  );

  return result.rows[0] || null;
}


/* =========================================================
   GET COMPANY WORKERS
========================================================= */

export async function getWorkers({
  companyId,
  search = "",
  trade = "all",
  status = "all",
  availability = "all",
}) {
  if (!companyId) {
    throw createServiceError(
      "Company ID is required.",
      400
    );
  }

  const normalizedSearch =
    String(search || "")
      .trim()
      .toLowerCase();

  const values = [
    companyId,
    normalizedSearch,
  ];

  let parameterIndex = 3;

  let tradeCondition = "";
  let statusCondition = "";
  let availabilityCondition = "";

  if (
    trade &&
    trade !== "all"
  ) {
    tradeCondition = `
      AND LOWER(
        COALESCE(w.trade, '')
      ) = LOWER($${parameterIndex})
    `;

    values.push(trade);

    parameterIndex += 1;
  }

  if (
    status &&
    status !== "all"
  ) {
    statusCondition = `
      AND w.employment_status = $${parameterIndex}
    `;

    values.push(status);

    parameterIndex += 1;
  }

  if (
    availability &&
    availability !== "all"
  ) {
    availabilityCondition = `
      AND w.availability = $${parameterIndex}
    `;

    values.push(availability);

    parameterIndex += 1;
  }

  const result = await pool.query(
    `
      SELECT
        w.id,
        w.company_id,
        w.company_member_id,

        w.trade,
        w.employment_status,
        w.availability,
        w.hire_date,
        w.notes,

        w.created_at,
        w.updated_at,

        cm.user_id,

        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        u.avatar_url,
        u.is_active,

        r.id AS role_id,
        r.name AS role_name,
        r.description AS role_description,

        COUNT(
          DISTINCT pm.id
        )::INTEGER AS project_count,

        COUNT(
          DISTINCT CASE
            WHEN p.status NOT IN (
              'completed',
              'cancelled'
            )
            THEN pm.id
          END
        )::INTEGER AS active_project_count,

        COUNT(
          DISTINCT t.id
        )::INTEGER AS task_count

      FROM workers w

      INNER JOIN company_members cm
        ON cm.id = w.company_member_id

      INNER JOIN users u
        ON u.id = cm.user_id

      LEFT JOIN roles r
        ON r.id = cm.role_id

      LEFT JOIN project_members pm
        ON pm.company_member_id = cm.id

      LEFT JOIN projects p
        ON p.id = pm.project_id
        AND p.company_id = w.company_id

      LEFT JOIN tasks t
        ON t.assigned_project_member_id = pm.id

      WHERE
        w.company_id = $1

        AND (
          $2 = ''
          OR LOWER(
            CONCAT_WS(
              ' ',
              u.first_name,
              u.last_name
            )
          ) LIKE '%' || $2 || '%'

          OR LOWER(
            COALESCE(u.email, '')
          ) LIKE '%' || $2 || '%'

          OR LOWER(
            COALESCE(u.phone, '')
          ) LIKE '%' || $2 || '%'

          OR LOWER(
            COALESCE(w.trade, '')
          ) LIKE '%' || $2 || '%'

          OR LOWER(
            COALESCE(r.name, '')
          ) LIKE '%' || $2 || '%'
        )

        ${tradeCondition}
        ${statusCondition}
        ${availabilityCondition}

      GROUP BY
        w.id,
        w.company_id,
        w.company_member_id,
        w.trade,
        w.employment_status,
        w.availability,
        w.hire_date,
        w.notes,
        w.created_at,
        w.updated_at,
        cm.user_id,
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        u.avatar_url,
        u.is_active,
        r.id,
        r.name,
        r.description

      ORDER BY
        CASE
          WHEN w.employment_status = 'active'
          THEN 1
          WHEN w.employment_status = 'on_leave'
          THEN 2
          ELSE 3
        END,

        u.first_name ASC,
        u.last_name ASC
    `,
    values
  );

  return result.rows;
}


/* =========================================================
   GET WORKER SUMMARY
========================================================= */

export async function getWorkerSummary({
  companyId,
}) {
  if (!companyId) {
    throw createServiceError(
      "Company ID is required.",
      400
    );
  }

  const result = await pool.query(
    `
      SELECT
        COUNT(*)::INTEGER AS total_workers,

        COUNT(*) FILTER (
          WHERE employment_status = 'active'
        )::INTEGER AS active_workers,

        COUNT(*) FILTER (
          WHERE employment_status = 'inactive'
        )::INTEGER AS inactive_workers,

        COUNT(*) FILTER (
          WHERE employment_status = 'on_leave'
        )::INTEGER AS workers_on_leave,

        COUNT(*) FILTER (
          WHERE availability = 'available'
            AND employment_status = 'active'
        )::INTEGER AS available_workers,

        COUNT(*) FILTER (
          WHERE availability = 'assigned'
            AND employment_status = 'active'
        )::INTEGER AS assigned_workers,

        COUNT(*) FILTER (
          WHERE availability = 'unavailable'
            AND employment_status = 'active'
        )::INTEGER AS unavailable_workers

      FROM workers

      WHERE company_id = $1
    `,
    [
      companyId,
    ]
  );

  const row =
    result.rows[0] || {};

  return {
    totalWorkers:
      Number(row.total_workers || 0),

    activeWorkers:
      Number(row.active_workers || 0),

    inactiveWorkers:
      Number(row.inactive_workers || 0),

    workersOnLeave:
      Number(row.workers_on_leave || 0),

    availableWorkers:
      Number(row.available_workers || 0),

    assignedWorkers:
      Number(row.assigned_workers || 0),

    unavailableWorkers:
      Number(row.unavailable_workers || 0),
  };
}


/* =========================================================
   GET AVAILABLE COMPANY MEMBERS
========================================================= */

export async function getAvailableWorkerMembers({
  companyId,
}) {
  if (!companyId) {
    throw createServiceError(
      "Company ID is required.",
      400
    );
  }

  const result = await pool.query(
    `
      SELECT
        cm.id AS company_member_id,

        u.id AS user_id,
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        u.avatar_url,

        r.id AS role_id,
        r.name AS role_name

      FROM company_members cm

      INNER JOIN users u
        ON u.id = cm.user_id

      LEFT JOIN roles r
        ON r.id = cm.role_id

      LEFT JOIN workers w
        ON w.company_member_id = cm.id
        AND w.company_id = cm.company_id

      WHERE cm.company_id = $1
        AND u.is_active = TRUE
        AND w.id IS NULL

      ORDER BY
        u.first_name ASC,
        u.last_name ASC
    `,
    [
      companyId,
    ]
  );

  return result.rows;
}


/* =========================================================
   CREATE WORKER
========================================================= */

export async function createWorker({
  companyId,
  companyMemberId,
  trade,
  employmentStatus = "active",
  availability = "available",
  hireDate = null,
  notes = null,
}) {
  if (!companyId) {
    throw createServiceError(
      "Company ID is required.",
      400
    );
  }

  if (!companyMemberId) {
    throw createServiceError(
      "Company member ID is required.",
      400
    );
  }

  const memberResult =
    await pool.query(
      `
        SELECT
          cm.id,
          cm.company_id,
          cm.user_id,
          u.first_name,
          u.last_name,
          u.is_active

        FROM company_members cm

        INNER JOIN users u
          ON u.id = cm.user_id

        WHERE cm.id = $1
          AND cm.company_id = $2

        LIMIT 1
      `,
      [
        companyMemberId,
        companyId,
      ]
    );

  if (
    memberResult.rows.length === 0
  ) {
    throw createServiceError(
      "The selected company member could not be found.",
      404
    );
  }

  if (
    !memberResult.rows[0].is_active
  ) {
    throw createServiceError(
      "The selected user is inactive.",
      400
    );
  }

  const existing =
    await pool.query(
      `
        SELECT id
        FROM workers
        WHERE company_id = $1
          AND company_member_id = $2
        LIMIT 1
      `,
      [
        companyId,
        companyMemberId,
      ]
    );

  if (
    existing.rows.length > 0
  ) {
    throw createServiceError(
      "This company member is already registered as a worker.",
      409
    );
  }

  const result =
    await pool.query(
      `
        INSERT INTO workers (
          company_id,
          company_member_id,
          trade,
          employment_status,
          availability,
          hire_date,
          notes
        )

        VALUES (
          $1,
          $2,
          $3,
          $4,
          $5,
          $6,
          $7
        )

        RETURNING
          id,
          company_id,
          company_member_id,
          trade,
          employment_status,
          availability,
          hire_date,
          notes,
          created_at,
          updated_at
      `,
      [
        companyId,
        companyMemberId,

        trade
          ? String(trade).trim()
          : null,

        employmentStatus,
        availability,

        hireDate || null,

        notes
          ? String(notes).trim()
          : null,
      ]
    );

  return getWorkerById({
    workerId:
      result.rows[0].id,
    companyId,
  });
}




/* =========================================================
   GET CURRENT WORKER PROJECTS
========================================================= */

export async function getMyWorkerProjects({ userId, companyId }) {
  const result = await pool.query(`
    SELECT DISTINCT
      p.*,
      pm.id AS project_member_id
    FROM workers w
    INNER JOIN company_members cm ON cm.id = w.company_member_id
    INNER JOIN project_members pm ON pm.company_member_id = cm.id
    INNER JOIN projects p ON p.id = pm.project_id
    WHERE cm.user_id = $1
      AND w.company_id = $2
      AND p.company_id = $2
    ORDER BY p.created_at DESC
  `, [userId, companyId]);
  return result.rows;
}

/* =========================================================
   GET CURRENT WORKER TASKS
========================================================= */

export async function getMyWorkerTasks({ userId, companyId }) {
  const result = await pool.query(`
    SELECT
      t.*,
      p.name AS project_name,
      p.location AS project_location
    FROM tasks t
    INNER JOIN project_members pm ON pm.id = t.assigned_project_member_id
    INNER JOIN company_members cm ON cm.id = pm.company_member_id
    INNER JOIN projects p ON p.id = pm.project_id
    WHERE cm.user_id = $1
      AND p.company_id = $2
    ORDER BY
      CASE WHEN t.status = 'completed' THEN 2 ELSE 1 END,
      t.due_date ASC NULLS LAST,
      t.created_at DESC
  `, [userId, companyId]);
  return result.rows;
}

/* =========================================================
   UPDATE WORKER
========================================================= */

export async function updateWorker({
  workerId,
  companyId,
  trade,
  employmentStatus,
  availability,
  hireDate,
  notes,
}) {
  const existing =
    await getWorkerById({
      workerId,
      companyId,
    });

  if (!existing) {
    throw createServiceError(
      "Worker not found.",
      404
    );
  }

  const nextTrade =
    trade !== undefined
      ? (
          trade === null
            ? null
            : String(trade).trim()
        )
      : existing.trade;

  const nextStatus =
    employmentStatus !== undefined
      ? employmentStatus
      : existing.employment_status;

  const nextAvailability =
    availability !== undefined
      ? availability
      : existing.availability;

  const nextHireDate =
    hireDate !== undefined
      ? hireDate || null
      : existing.hire_date;

  const nextNotes =
    notes !== undefined
      ? (
          notes === null
            ? null
            : String(notes).trim()
        )
      : existing.notes;

  const result =
    await pool.query(
      `
        UPDATE workers

        SET
          trade = $1,
          employment_status = $2,
          availability = $3,
          hire_date = $4,
          notes = $5

        WHERE id = $6
          AND company_id = $7

        RETURNING id
      `,
      [
        nextTrade,
        nextStatus,
        nextAvailability,
        nextHireDate,
        nextNotes,
        workerId,
        companyId,
      ]
    );

  if (
    result.rows.length === 0
  ) {
    throw createServiceError(
      "Worker not found.",
      404
    );
  }

  return getWorkerById({
    workerId,
    companyId,
  });
}


/* =========================================================
   DELETE WORKER PROFILE
========================================================= */

export async function deleteWorker({
  workerId,
  companyId,
}) {
  const existing =
    await getWorkerById({
      workerId,
      companyId,
    });

  if (!existing) {
    throw createServiceError(
      "Worker not found.",
      404
    );
  }

  await pool.query(
    `
      DELETE FROM workers

      WHERE id = $1
        AND company_id = $2
    `,
    [
      workerId,
      companyId,
    ]
  );

  return {
    id: workerId,
  };
}