import pool from "../config/database.js";

/* =========================================================
   VERIFY PROJECT
========================================================= */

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

  return result.rows[0] || null;
}

/* =========================================================
   VERIFY PROJECT MEMBER
========================================================= */

async function verifyProjectMember(
  projectId,
  projectMemberId
) {
  const result = await pool.query(
    `
      SELECT
        pm.id,
        pm.project_id,
        pm.company_member_id,
        cm.user_id
      FROM project_members pm
      INNER JOIN company_members cm
        ON cm.id = pm.company_member_id
      WHERE pm.id = $1
        AND pm.project_id = $2
      LIMIT 1
    `,
    [
      projectMemberId,
      projectId,
    ]
  );

  return result.rows[0] || null;
}

/* =========================================================
   CREATE TASK
========================================================= */

export async function createTask({
  projectId,
  companyId,
  userId,
  assignedProjectMemberId,
  title,
  description,
  status,
  priority,
  progress,
  startDate,
  dueDate,
}) {
  const project = await verifyProject(
    projectId,
    companyId
  );

  if (!project) {
    const error = new Error(
      "Project not found."
    );

    error.statusCode = 404;

    throw error;
  }

  /*
  |--------------------------------------------------------------------------
  | Normalize assignment
  |--------------------------------------------------------------------------
  */

  const normalizedAssignee =
    assignedProjectMemberId === undefined ||
    assignedProjectMemberId === null ||
    assignedProjectMemberId === ""
      ? null
      : String(assignedProjectMemberId).trim();

  /*
  |--------------------------------------------------------------------------
  | Verify assignment
  |--------------------------------------------------------------------------
  */

  if (normalizedAssignee) {
    const member =
      await verifyProjectMember(
        projectId,
        normalizedAssignee
      );

    if (!member) {
      const error = new Error(
        "Assigned member does not belong to this project."
      );

      error.statusCode = 400;

      throw error;
    }
  }

  const effectiveStatus =
    status || "todo";

  const effectivePriority =
    priority || "medium";

  const effectiveProgress =
    effectiveStatus === "completed"
      ? 100
      : progress ?? 0;

  const completedAt =
    effectiveStatus === "completed"
      ? new Date()
      : null;

  const result = await pool.query(
    `
      INSERT INTO tasks (
        project_id,
        assigned_project_member_id,
        created_by,
        title,
        description,
        status,
        priority,
        progress,
        start_date,
        due_date,
        completed_at
      )
      VALUES (
        $1,
        $2,
        $3,
        $4,
        $5,
        $6,
        $7,
        $8,
        $9,
        $10,
        $11
      )
      RETURNING
        id,
        project_id,
        assigned_project_member_id,
        created_by,
        title,
        description,
        status,
        priority,
        progress,
        start_date,
        due_date,
        completed_at,
        created_at,
        updated_at
    `,
    [
      projectId,
      normalizedAssignee,
      userId,
      String(title).trim(),
      description
        ? String(description).trim()
        : null,
      effectiveStatus,
      effectivePriority,
      effectiveProgress,
      startDate || null,
      dueDate || null,
      completedAt,
    ]
  );

  return result.rows[0];
}

/* =========================================================
   GET PROJECT TASKS
========================================================= */

export async function getProjectTasks(
  projectId,
  companyId
) {
  const project = await verifyProject(
    projectId,
    companyId
  );

  if (!project) {
    const error = new Error(
      "Project not found."
    );

    error.statusCode = 404;

    throw error;
  }

  const result = await pool.query(
    `
      SELECT
        t.id,
        t.project_id,
        t.assigned_project_member_id,
        t.created_by,
        t.title,
        t.description,
        t.status,
        t.priority,
        t.progress,
        t.start_date,
        t.due_date,
        t.completed_at,
        t.created_at,
        t.updated_at,

        u.first_name AS creator_first_name,
        u.last_name AS creator_last_name,

        pm.company_member_id,

        cm.user_id AS assignee_user_id,

        au.first_name AS assignee_first_name,
        au.last_name AS assignee_last_name,
        au.email AS assignee_email

      FROM tasks t

      INNER JOIN users u
        ON u.id = t.created_by

      LEFT JOIN project_members pm
        ON pm.id = t.assigned_project_member_id

      LEFT JOIN company_members cm
        ON cm.id = pm.company_member_id

      LEFT JOIN users au
        ON au.id = cm.user_id

      WHERE t.project_id = $1

      ORDER BY
        CASE t.priority
          WHEN 'urgent' THEN 1
          WHEN 'high' THEN 2
          WHEN 'medium' THEN 3
          WHEN 'low' THEN 4
          ELSE 5
        END,

        t.due_date ASC NULLS LAST,

        t.created_at DESC
    `,
    [projectId]
  );

  return result.rows;
}

/* =========================================================
   GET SINGLE TASK
========================================================= */

export async function getTaskById(
  projectId,
  taskId,
  companyId
) {
  const project = await verifyProject(
    projectId,
    companyId
  );

  if (!project) {
    const error = new Error(
      "Project not found."
    );

    error.statusCode = 404;

    throw error;
  }

  const result = await pool.query(
    `
      SELECT
        t.id,
        t.project_id,
        t.assigned_project_member_id,
        t.created_by,
        t.title,
        t.description,
        t.status,
        t.priority,
        t.progress,
        t.start_date,
        t.due_date,
        t.completed_at,
        t.created_at,
        t.updated_at,

        u.first_name AS creator_first_name,
        u.last_name AS creator_last_name,

        pm.company_member_id,

        cm.user_id AS assignee_user_id,

        au.first_name AS assignee_first_name,
        au.last_name AS assignee_last_name,
        au.email AS assignee_email

      FROM tasks t

      INNER JOIN users u
        ON u.id = t.created_by

      LEFT JOIN project_members pm
        ON pm.id = t.assigned_project_member_id

      LEFT JOIN company_members cm
        ON cm.id = pm.company_member_id

      LEFT JOIN users au
        ON au.id = cm.user_id

      WHERE t.id = $1
        AND t.project_id = $2

      LIMIT 1
    `,
    [
      taskId,
      projectId,
    ]
  );

  return result.rows[0] || null;
}

/* =========================================================
   UPDATE TASK
========================================================= */

export async function updateTask({
  projectId,
  taskId,
  companyId,
  assignedProjectMemberId,
  title,
  description,
  status,
  priority,
  progress,
  startDate,
  dueDate,
  completedAt,
  assignmentProvided = false,
}) {
  const project = await verifyProject(
    projectId,
    companyId
  );

  if (!project) {
    const error = new Error(
      "Project not found."
    );

    error.statusCode = 404;

    throw error;
  }

  const existingTaskResult =
    await pool.query(
      `
        SELECT
          id,
          status,
          progress,
          completed_at,
          assigned_project_member_id
        FROM tasks
        WHERE id = $1
          AND project_id = $2
        LIMIT 1
      `,
      [
        taskId,
        projectId,
      ]
    );

  if (!existingTaskResult.rows[0]) {
    return null;
  }

  /*
  |--------------------------------------------------------------------------
  | Normalize assignment
  |--------------------------------------------------------------------------
  */

  const normalizedAssignee =
    assignedProjectMemberId === undefined ||
    assignedProjectMemberId === null ||
    assignedProjectMemberId === ""
      ? null
      : String(assignedProjectMemberId).trim();

  /*
  |--------------------------------------------------------------------------
  | Verify new assignee
  |--------------------------------------------------------------------------
  */

  if (
    assignmentProvided &&
    normalizedAssignee
  ) {
    const member =
      await verifyProjectMember(
        projectId,
        normalizedAssignee
      );

    if (!member) {
      const error = new Error(
        "Assigned member does not belong to this project."
      );

      error.statusCode = 400;

      throw error;
    }
  }

  const fields = [];
  const values = [];

  let parameterIndex = 1;

  /*
  |--------------------------------------------------------------------------
  | ASSIGNMENT
  |--------------------------------------------------------------------------
  */

  if (assignmentProvided) {
    fields.push(
      `assigned_project_member_id = $${parameterIndex}`
    );

    values.push(
      normalizedAssignee
    );

    parameterIndex++;
  }

  /*
  |--------------------------------------------------------------------------
  | TITLE
  |--------------------------------------------------------------------------
  */

  if (title !== undefined) {
    fields.push(
      `title = $${parameterIndex}`
    );

    values.push(
      String(title).trim()
    );

    parameterIndex++;
  }

  /*
  |--------------------------------------------------------------------------
  | DESCRIPTION
  |--------------------------------------------------------------------------
  */

  if (description !== undefined) {
    fields.push(
      `description = $${parameterIndex}`
    );

    values.push(
      description === null ||
      !String(description).trim()
        ? null
        : String(description).trim()
    );

    parameterIndex++;
  }

  /*
  |--------------------------------------------------------------------------
  | STATUS
  |--------------------------------------------------------------------------
  */

  if (status !== undefined) {
    fields.push(
      `status = $${parameterIndex}`
    );

    values.push(status);

    parameterIndex++;
  }

  /*
  |--------------------------------------------------------------------------
  | PRIORITY
  |--------------------------------------------------------------------------
  */

  if (priority !== undefined) {
    fields.push(
      `priority = $${parameterIndex}`
    );

    values.push(priority);

    parameterIndex++;
  }

  /*
  |--------------------------------------------------------------------------
  | PROGRESS
  |--------------------------------------------------------------------------
  */

  if (progress !== undefined) {
    fields.push(
      `progress = $${parameterIndex}`
    );

    values.push(
      Number(progress)
    );

    parameterIndex++;
  }

  /*
  |--------------------------------------------------------------------------
  | START DATE
  |--------------------------------------------------------------------------
  */

  if (startDate !== undefined) {
    fields.push(
      `start_date = $${parameterIndex}`
    );

    values.push(
      startDate || null
    );

    parameterIndex++;
  }

  /*
  |--------------------------------------------------------------------------
  | DUE DATE
  |--------------------------------------------------------------------------
  */

  if (dueDate !== undefined) {
    fields.push(
      `due_date = $${parameterIndex}`
    );

    values.push(
      dueDate || null
    );

    parameterIndex++;
  }

  /*
  |--------------------------------------------------------------------------
  | COMPLETED DATE
  |--------------------------------------------------------------------------
  */

  if (completedAt !== undefined) {
    fields.push(
      `completed_at = $${parameterIndex}`
    );

    values.push(
      completedAt || null
    );

    parameterIndex++;
  }

  /*
  |--------------------------------------------------------------------------
  | NOTHING TO UPDATE
  |--------------------------------------------------------------------------
  */

  if (fields.length === 0) {
    const result = await pool.query(
      `
        SELECT
          id,
          project_id,
          assigned_project_member_id,
          created_by,
          title,
          description,
          status,
          priority,
          progress,
          start_date,
          due_date,
          completed_at,
          created_at,
          updated_at
        FROM tasks
        WHERE id = $1
          AND project_id = $2
        LIMIT 1
      `,
      [
        taskId,
        projectId,
      ]
    );

    return result.rows[0] || null;
  }

  fields.push(
    "updated_at = NOW()"
  );

  /*
  |--------------------------------------------------------------------------
  | TASK ID
  |--------------------------------------------------------------------------
  */

  values.push(taskId);

  const taskIdParameter =
    parameterIndex;

  parameterIndex++;

  /*
  |--------------------------------------------------------------------------
  | PROJECT ID
  |--------------------------------------------------------------------------
  */

  values.push(projectId);

  const projectIdParameter =
    parameterIndex;

  /*
  |--------------------------------------------------------------------------
  | UPDATE
  |--------------------------------------------------------------------------
  */

  const result = await pool.query(
    `
      UPDATE tasks

      SET
        ${fields.join(",\n        ")}

      WHERE id = $${taskIdParameter}
        AND project_id = $${projectIdParameter}

      RETURNING
        id,
        project_id,
        assigned_project_member_id,
        created_by,
        title,
        description,
        status,
        priority,
        progress,
        start_date,
        due_date,
        completed_at,
        created_at,
        updated_at
    `,
    values
  );

  return result.rows[0] || null;
}

/* =========================================================
   DELETE TASK
========================================================= */

export async function deleteTask(
  projectId,
  taskId,
  companyId
) {
  const project = await verifyProject(
    projectId,
    companyId
  );

  if (!project) {
    const error = new Error(
      "Project not found."
    );

    error.statusCode = 404;

    throw error;
  }

  const result = await pool.query(
    `
      DELETE FROM tasks
      WHERE id = $1
        AND project_id = $2
      RETURNING
        id,
        project_id,
        title
    `,
    [
      taskId,
      projectId,
    ]
  );

  return result.rows[0] || null;
}