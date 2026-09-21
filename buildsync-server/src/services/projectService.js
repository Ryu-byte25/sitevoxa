import pool from "../config/database.js";

const PROJECT_SELECT = `
  SELECT
    p.id,
    p.company_id,
    p.name,
    p.project_code,
    p.description,
    p.location,
    p.status,
    p.budget,
    p.progress,

    p.start_date,
    p.expected_end_date,
    p.actual_end_date,

    p.manager_id,
    p.manager_name,

    p.client_id,
    p.client_name,
    p.client_record_id,


    p.created_by,
    p.created_at,
    p.updated_at,

    manager.first_name AS manager_first_name,
    manager.last_name AS manager_last_name,
    manager.email AS manager_email,

    client.first_name AS client_first_name,
    client.last_name AS client_last_name,
    client.email AS client_email,

    creator.first_name AS creator_first_name,
    creator.last_name AS creator_last_name

  FROM projects p

  LEFT JOIN users manager
    ON manager.id = p.manager_id

  LEFT JOIN users client
    ON client.id = p.client_id

  INNER JOIN users creator
    ON creator.id = p.created_by
`;

export async function createProject({
  companyId,
  userId,
  name,
  projectCode,
  description,
  location,
  status,
  budget,
  progress,
  startDate,
  expectedEndDate,
  managerId,
  managerName,
  clientId,
  clientName,
  clientRecordId,
}) {
   const safeProgress = Math.max(
    0,
    Math.min(100, Number(progress) || 0)
  );

  console.log("CREATE PROJECT PROGRESS:", {
    progress,
    safeProgress,
  });

  const result = await pool.query(
    `
    INSERT INTO projects (
      company_id,
      name,
      project_code,
      description,
      location,
      status,
      budget,
      progress,
      start_date,
      expected_end_date,
      manager_id,
      manager_name,
      client_id,
      client_name,
      client_record_id,
      created_by
    )
    VALUES (
      $1, $2, $3, $4, $5, $6,
      $7, $8, $9, $10, $11,
      $12, $13, $14, $15, $16
    )
    RETURNING id
    `,
    [
      companyId,
      name.trim(),
      projectCode?.trim() || null,
      description?.trim() || null,
      location?.trim() || null,
      status || "planning",
      budget ?? null,
      safeProgress,
      startDate || null,
      expectedEndDate || null,
      managerId || null,
      managerName?.trim() || null,
      clientId || null,
      clientName?.trim() || null,
      clientRecordId || null,
      userId,
    ]
  );

  return getProjectById(
    result.rows[0].id,
    companyId
  );
}

export async function getCompanyProjects(companyId) {
  const result = await pool.query(
    `
    ${PROJECT_SELECT}

    WHERE p.company_id = $1

    ORDER BY p.created_at DESC
    `,
    [companyId]
  );

  return result.rows;
}

export async function getProjectById(
  projectId,
  companyId
) {
  const result = await pool.query(
    `
    ${PROJECT_SELECT}

    WHERE p.id = $1
      AND p.company_id = $2

    LIMIT 1
    `,
    [projectId, companyId]
  );

  return result.rows[0] || null;
}

export async function updateProject({
  projectId,
  companyId,
  name,
  projectCode,
  description,
  location,
  status,
  budget,
  progress,
  startDate,
  expectedEndDate,
  actualEndDate,
  managerId,
  managerName,
  clientId,
  clientName,
  clientRecordId,
}) {
  const safeProgress =
    progress === undefined || progress === null
      ? null
      : Math.max(
          0,
          Math.min(100, Number(progress) || 0)
        );

  const result = await pool.query(
    `
    UPDATE projects
    SET
      name = COALESCE($1, name),
      project_code = COALESCE($2, project_code),
      description = COALESCE($3, description),
      location = COALESCE($4, location),
      status = COALESCE($5, status),
      budget = COALESCE($6, budget),
      progress = COALESCE($7, progress),

      start_date = COALESCE($8, start_date),
      expected_end_date = COALESCE($9, expected_end_date),
      actual_end_date = COALESCE($10, actual_end_date),

      manager_id = COALESCE($11, manager_id),
      manager_name = COALESCE($12, manager_name),

      client_id = COALESCE($13, client_id),
      client_name = COALESCE($14, client_name),
      client_record_id = COALESCE($15, client_record_id),

      updated_at = NOW()

    WHERE id = $16
      AND company_id = $17

    RETURNING id
    `,
    [
      name?.trim() || null,
      projectCode?.trim() || null,
      description?.trim() || null,
      location?.trim() || null,
      status || null,
      budget ?? null,
      safeProgress,

      startDate || null,
      expectedEndDate || null,
      actualEndDate || null,

      managerId || null,
      managerName?.trim() || null,

      clientId || null,
      clientName?.trim() || null,
      clientRecordId || null,

      projectId,
      companyId,
    ]
  );

  if (result.rows.length === 0) {
    return null;
  }

  return getProjectById(
    projectId,
    companyId
  );
}

export async function deleteProject(
  projectId,
  companyId
) {
  const result = await pool.query(
    `
    DELETE FROM projects

    WHERE id = $1
      AND company_id = $2

    RETURNING id, name
    `,
    [projectId, companyId]
  );

  return result.rows[0] || null;
}