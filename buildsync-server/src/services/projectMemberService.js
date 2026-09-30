import pool from "../config/database.js";

const ALLOWED_PROJECT_ROLES = [
  "project_manager",
  "site_engineer",
  "worker",
  "client",
  "member",
];

function accessError(message, statusCode, code) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

async function getRequesterProjectAccess({ projectId, companyId, userId }) {
  const result = await pool.query(
    `
    SELECT
      p.id AS project_id,
      p.company_id,
      p.name AS project_name,
      p.manager_id,
      p.client_id,
      cm.id AS company_member_id,
      cm.user_id,
      r.name AS company_role,
      pm.id AS project_member_id,
      pm.role AS project_role
    FROM projects p
    INNER JOIN company_members cm
      ON cm.company_id = p.company_id
     AND cm.user_id = $3
    INNER JOIN users u
      ON u.id = cm.user_id
    INNER JOIN roles r
      ON r.id = cm.role_id
    LEFT JOIN project_members pm
      ON pm.project_id = p.id
     AND pm.company_member_id = cm.id
    WHERE p.id = $1
      AND p.company_id = $2
      AND u.is_active = TRUE
    LIMIT 1
    `,
    [projectId, companyId, userId]
  );

  if (!result.rows[0]) {
    const project = await pool.query(
      `SELECT id FROM projects WHERE id = $1 AND company_id = $2 LIMIT 1`,
      [projectId, companyId]
    );
    if (!project.rows[0]) {
      throw accessError("Project not found.", 404, "PROJECT_NOT_FOUND");
    }
    throw accessError("You do not have access to this project.", 403, "PROJECT_ACCESS_DENIED");
  }

  const access = result.rows[0];
  const companyRole = String(access.company_role || "").trim().toLowerCase();
  const membershipRole = String(access.project_role || "").trim().toLowerCase();
  const isDirectManager = String(access.manager_id || "") === String(userId);
  const isDirectClient = String(access.client_id || "") === String(userId);

  return {
    ...access,
    company_role: companyRole,
    project_role: isDirectManager
      ? "project_manager"
      : isDirectClient
        ? "client"
        : membershipRole,
    is_direct_manager: isDirectManager,
    is_direct_client: isDirectClient,
  };
}

async function verifyProjectManagementAccess({ projectId, companyId, userId }) {
  const access = await getRequesterProjectAccess({ projectId, companyId, userId });

  if (access.company_role === "owner" || access.company_role === "admin") {
    return access;
  }

  if (access.project_role === "project_manager") {
    return access;
  }

  throw accessError(
    "You do not have permission to manage members of this project.",
    403,
    "PROJECT_MEMBER_MANAGEMENT_DENIED"
  );
}

async function verifyProjectAccess({ projectId, companyId, userId }) {
  const access = await getRequesterProjectAccess({ projectId, companyId, userId });

  if (access.company_role === "owner" || access.company_role === "admin") {
    return access;
  }

  if (access.is_direct_manager || access.is_direct_client || access.project_member_id) {
    return access;
  }

  throw accessError("You do not have access to this project.", 403, "PROJECT_ACCESS_DENIED");
}

export async function addProjectMember({ projectId, companyId, companyMemberId, role, userId }) {
  await verifyProjectManagementAccess({ projectId, companyId, userId });

  const normalizedRole = String(role || "member").trim().toLowerCase();
  if (!ALLOWED_PROJECT_ROLES.includes(normalizedRole)) {
    throw accessError("Invalid project member role.", 400, "INVALID_PROJECT_MEMBER_ROLE");
  }

  const companyMemberResult = await pool.query(
    `
    SELECT
      cm.id AS company_member_id,
      cm.user_id,
      cm.company_id,
      u.first_name,
      u.last_name,
      u.email,
      u.phone,
      u.avatar_url
    FROM company_members cm
    INNER JOIN users u ON u.id = cm.user_id
    WHERE cm.id = $1
      AND cm.company_id = $2
      AND u.is_active = TRUE
    LIMIT 1
    `,
    [companyMemberId, companyId]
  );

  if (!companyMemberResult.rows[0]) {
    throw accessError("Company member not found.", 404, "COMPANY_MEMBER_NOT_FOUND");
  }

  const result = await pool.query(
    `
    INSERT INTO project_members (project_id, company_member_id, role)
    VALUES ($1, $2, $3)
    RETURNING id
    `,
    [projectId, companyMemberId, normalizedRole]
  );

  return getProjectMemberById(result.rows[0].id, projectId, companyId);
}

export async function getProjectMembers(projectId, companyId, userId) {
  await verifyProjectAccess({ projectId, companyId, userId });

  const result = await pool.query(
    `
    SELECT
      pm.id,
      pm.project_id,
      pm.company_member_id,
      pm.role,
      pm.joined_at,
      pm.created_at,
      pm.updated_at,
      cm.user_id,
      u.first_name,
      u.last_name,
      u.email,
      u.phone,
      u.avatar_url
    FROM project_members pm
    INNER JOIN company_members cm ON cm.id = pm.company_member_id
    INNER JOIN users u ON u.id = cm.user_id
    INNER JOIN projects p ON p.id = pm.project_id
    WHERE pm.project_id = $1
      AND p.company_id = $2
      AND cm.company_id = $2
      AND u.is_active = TRUE
    ORDER BY pm.created_at ASC
    `,
    [projectId, companyId]
  );

  return result.rows;
}

export async function updateProjectMember({ projectMemberId, projectId, companyId, role, userId }) {
  await verifyProjectManagementAccess({ projectId, companyId, userId });

  const normalizedRole = String(role || "").trim().toLowerCase();
  if (!ALLOWED_PROJECT_ROLES.includes(normalizedRole)) {
    throw accessError("Invalid project member role.", 400, "INVALID_PROJECT_MEMBER_ROLE");
  }

  const result = await pool.query(
    `
    UPDATE project_members pm
    SET role = $1
    FROM projects p
    WHERE pm.id = $2
      AND pm.project_id = $3
      AND p.id = pm.project_id
      AND p.company_id = $4
    RETURNING pm.id
    `,
    [normalizedRole, projectMemberId, projectId, companyId]
  );

  if (!result.rows.length) return null;
  return getProjectMemberById(projectMemberId, projectId, companyId);
}

export async function removeProjectMember({ projectMemberId, projectId, companyId, userId }) {
  await verifyProjectManagementAccess({ projectId, companyId, userId });

  const result = await pool.query(
    `
    DELETE FROM project_members pm
    USING projects p
    WHERE pm.id = $1
      AND pm.project_id = $2
      AND p.id = pm.project_id
      AND p.company_id = $3
    RETURNING pm.id, pm.company_member_id, pm.project_id, pm.role
    `,
    [projectMemberId, projectId, companyId]
  );

  return result.rows[0] || null;
}

async function getProjectMemberById(memberId, projectId, companyId) {
  const result = await pool.query(
    `
    SELECT
      pm.id,
      pm.project_id,
      pm.company_member_id,
      pm.role,
      pm.joined_at,
      pm.created_at,
      pm.updated_at,
      cm.user_id,
      u.first_name,
      u.last_name,
      u.email,
      u.phone,
      u.avatar_url
    FROM project_members pm
    INNER JOIN company_members cm ON cm.id = pm.company_member_id
    INNER JOIN users u ON u.id = cm.user_id
    INNER JOIN projects p ON p.id = pm.project_id
    WHERE pm.id = $1
      AND pm.project_id = $2
      AND p.company_id = $3
    LIMIT 1
    `,
    [memberId, projectId, companyId]
  );

  return result.rows[0] || null;
}
