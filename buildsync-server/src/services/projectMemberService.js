import pool from "../config/database.js";

/*
|--------------------------------------------------------------------------
| PROJECT MEMBER ROLES
|--------------------------------------------------------------------------
*/

const ALLOWED_PROJECT_ROLES = [
  "project_manager",
  "site_engineer",
  "worker",
  "client",
  "member",
];

/*
|--------------------------------------------------------------------------
| VERIFY PROJECT MANAGEMENT ACCESS
|--------------------------------------------------------------------------
|
| Owners/admins:
|   Can manage members across all projects in their company.
|
| Project managers:
|   Can manage members only on projects where they are assigned
|   with project_members.role = "project_manager".
|
|--------------------------------------------------------------------------
*/

async function verifyProjectManagementAccess({
  projectId,
  companyId,
  userId,
}) {
  const result = await pool.query(
    `
    SELECT
      p.id AS project_id,
      p.company_id,

      cm.id AS company_member_id,
      cm.user_id,

      r.name AS company_role,

      pm.id AS project_member_id,
      pm.role AS project_role

    FROM projects p

    INNER JOIN company_members cm
      ON cm.company_id = p.company_id

    INNER JOIN users u
      ON u.id = cm.user_id

    INNER JOIN roles r
      ON r.id = cm.role_id

    LEFT JOIN project_members pm
      ON pm.project_id = p.id
      AND pm.company_member_id = cm.id

    WHERE p.id = $1
      AND p.company_id = $2
      AND cm.user_id = $3
      AND u.is_active = TRUE

    LIMIT 1
    `,
    [
      projectId,
      companyId,
      userId,
    ]
  );

  /*
  |--------------------------------------------------------------------------
  | Project/user relationship not found
  |--------------------------------------------------------------------------
  */

  if (result.rows.length === 0) {
    const error = new Error(
      "You do not have access to this project."
    );

    error.statusCode = 403;
    error.code = "PROJECT_ACCESS_DENIED";

    throw error;
  }

  const access = result.rows[0];

  const companyRole = String(
    access.company_role || ""
  )
    .trim()
    .toLowerCase();

  const projectRole = String(
    access.project_role || ""
  )
    .trim()
    .toLowerCase();

  /*
  |--------------------------------------------------------------------------
  | OWNER / ADMIN
  |--------------------------------------------------------------------------
  */

  if (
    companyRole === "owner" ||
    companyRole === "admin"
  ) {
    return access;
  }

  /*
  |--------------------------------------------------------------------------
  | PROJECT MANAGER
  |--------------------------------------------------------------------------
  */

  if (
    projectRole === "project_manager"
  ) {
    return access;
  }

  /*
  |--------------------------------------------------------------------------
  | Access denied
  |--------------------------------------------------------------------------
  */

  const error = new Error(
    "You do not have permission to manage members of this project."
  );

  error.statusCode = 403;
  error.code =
    "PROJECT_MEMBER_MANAGEMENT_DENIED";

  throw error;
}

/*
|--------------------------------------------------------------------------
| VERIFY PROJECT ACCESS
|--------------------------------------------------------------------------
|
| Used when simply viewing project members.
|
| Owners/admins:
|   Can view all company projects.
|
| Other users:
|   Must be assigned to the project.
|
|--------------------------------------------------------------------------
*/

async function verifyProjectAccess({
  projectId,
  companyId,
  userId,
}) {
  const result = await pool.query(
    `
    SELECT
      p.id AS project_id,
      p.company_id,
      p.name AS project_name,

      cm.id AS company_member_id,
      pm.id AS project_member_id,
      pm.role AS project_role,

      r.name AS company_role

    FROM projects p

    INNER JOIN company_members cm
      ON cm.company_id = p.company_id

    INNER JOIN users u
      ON u.id = cm.user_id

    INNER JOIN roles r
      ON r.id = cm.role_id

    LEFT JOIN project_members pm
      ON pm.project_id = p.id
      AND pm.company_member_id = cm.id

    WHERE p.id = $1
      AND p.company_id = $2
      AND cm.user_id = $3
      AND u.is_active = TRUE

    LIMIT 1
    `,
    [
      projectId,
      companyId,
      userId,
    ]
  );

  /*
  |--------------------------------------------------------------------------
  | Project doesn't belong to company/user relationship
  |--------------------------------------------------------------------------
  */

  if (result.rows.length === 0) {
    const projectResult = await pool.query(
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

    if (projectResult.rows.length === 0) {
      const error = new Error(
        "Project not found."
      );

      error.statusCode = 404;
      error.code = "PROJECT_NOT_FOUND";

      throw error;
    }

    const error = new Error(
      "You do not have access to this project."
    );

    error.statusCode = 403;
    error.code = "PROJECT_ACCESS_DENIED";

    throw error;
  }

  const access = result.rows[0];

  const companyRole = String(
    access.company_role || ""
  )
    .trim()
    .toLowerCase();

  /*
  |--------------------------------------------------------------------------
  | Owner/admin have company-wide project access
  |--------------------------------------------------------------------------
  */

  if (
    companyRole === "owner" ||
    companyRole === "admin"
  ) {
    return access;
  }

  /*
  |--------------------------------------------------------------------------
  | Regular users must be project members
  |--------------------------------------------------------------------------
  */

  if (!access.project_member_id) {
    const error = new Error(
      "You do not have access to this project."
    );

    error.statusCode = 403;
    error.code = "PROJECT_ACCESS_DENIED";

    throw error;
  }

  return access;
}

/*
|--------------------------------------------------------------------------
| ADD PROJECT MEMBER
|--------------------------------------------------------------------------
*/

export async function addProjectMember({
  projectId,
  companyId,
  companyMemberId,
  role,
  userId,
}) {
  /*
  |--------------------------------------------------------------------------
  | Verify requester can manage project members
  |--------------------------------------------------------------------------
  */

  await verifyProjectManagementAccess({
    projectId,
    companyId,
    userId,
  });

  /*
  |--------------------------------------------------------------------------
  | Normalize role
  |--------------------------------------------------------------------------
  */

  const normalizedRole = String(
    role || "member"
  )
    .trim()
    .toLowerCase();

  /*
  |--------------------------------------------------------------------------
  | Validate role
  |--------------------------------------------------------------------------
  */

  if (
    !ALLOWED_PROJECT_ROLES.includes(
      normalizedRole
    )
  ) {
    const error = new Error(
      "Invalid project member role."
    );

    error.statusCode = 400;
    error.code =
      "INVALID_PROJECT_MEMBER_ROLE";

    throw error;
  }

  /*
  |--------------------------------------------------------------------------
  | Verify selected company member
  |--------------------------------------------------------------------------
  */

  const companyMemberResult =
    await pool.query(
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

      INNER JOIN users u
        ON u.id = cm.user_id

      WHERE cm.id = $1
        AND cm.company_id = $2
        AND u.is_active = TRUE

      LIMIT 1
      `,
      [
        companyMemberId,
        companyId,
      ]
    );

  if (
    companyMemberResult.rows.length === 0
  ) {
    const error = new Error(
      "Company member not found."
    );

    error.statusCode = 404;
    error.code =
      "COMPANY_MEMBER_NOT_FOUND";

    throw error;
  }

  /*
  |--------------------------------------------------------------------------
  | Insert project assignment
  |--------------------------------------------------------------------------
  */

  const result = await pool.query(
    `
    INSERT INTO project_members (
      project_id,
      company_member_id,
      role
    )

    VALUES ($1, $2, $3)

    RETURNING id
    `,
    [
      projectId,
      companyMemberId,
      normalizedRole,
    ]
  );

  /*
  |--------------------------------------------------------------------------
  | Return complete member
  |--------------------------------------------------------------------------
  */

  return getProjectMemberById(
    result.rows[0].id,
    projectId,
    companyId
  );
}

/*
|--------------------------------------------------------------------------
| GET PROJECT MEMBERS
|--------------------------------------------------------------------------
*/

export async function getProjectMembers(
  projectId,
  companyId,
  userId
) {
  /*
  |--------------------------------------------------------------------------
  | Verify requester can access project
  |--------------------------------------------------------------------------
  */

  await verifyProjectAccess({
    projectId,
    companyId,
    userId,
  });

  /*
  |--------------------------------------------------------------------------
  | Get project members
  |--------------------------------------------------------------------------
  */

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

    INNER JOIN company_members cm
      ON cm.id = pm.company_member_id

    INNER JOIN users u
      ON u.id = cm.user_id

    INNER JOIN projects p
      ON p.id = pm.project_id

    WHERE pm.project_id = $1
      AND p.company_id = $2
      AND cm.company_id = $2
      AND u.is_active = TRUE

    ORDER BY
      pm.created_at ASC
    `,
    [
      projectId,
      companyId,
    ]
  );

  return result.rows;
}

/*
|--------------------------------------------------------------------------
| UPDATE PROJECT MEMBER
|--------------------------------------------------------------------------
*/

export async function updateProjectMember({
  projectMemberId,
  projectId,
  companyId,
  role,
  userId,
}) {
  /*
  |--------------------------------------------------------------------------
  | Verify requester can manage project members
  |--------------------------------------------------------------------------
  */

  await verifyProjectManagementAccess({
    projectId,
    companyId,
    userId,
  });

  /*
  |--------------------------------------------------------------------------
  | Normalize role
  |--------------------------------------------------------------------------
  */

  const normalizedRole = String(
    role || ""
  )
    .trim()
    .toLowerCase();

  /*
  |--------------------------------------------------------------------------
  | Validate role
  |--------------------------------------------------------------------------
  */

  if (
    !ALLOWED_PROJECT_ROLES.includes(
      normalizedRole
    )
  ) {
    const error = new Error(
      "Invalid project member role."
    );

    error.statusCode = 400;
    error.code =
      "INVALID_PROJECT_MEMBER_ROLE";

    throw error;
  }

  /*
  |--------------------------------------------------------------------------
  | Update membership
  |--------------------------------------------------------------------------
  */

  const result = await pool.query(
    `
    UPDATE project_members pm

    SET
      role = $1

    FROM projects p

    WHERE pm.id = $2
      AND pm.project_id = $3
      AND p.id = pm.project_id
      AND p.company_id = $4

    RETURNING pm.id
    `,
    [
      normalizedRole,
      projectMemberId,
      projectId,
      companyId,
    ]
  );

  /*
  |--------------------------------------------------------------------------
  | Member not found
  |--------------------------------------------------------------------------
  */

  if (
    result.rows.length === 0
  ) {
    return null;
  }

  /*
  |--------------------------------------------------------------------------
  | Return updated member
  |--------------------------------------------------------------------------
  */

  return getProjectMemberById(
    projectMemberId,
    projectId,
    companyId
  );
}

/*
|--------------------------------------------------------------------------
| REMOVE PROJECT MEMBER
|--------------------------------------------------------------------------
*/

export async function removeProjectMember({
  projectMemberId,
  projectId,
  companyId,
  userId,
}) {
  /*
  |--------------------------------------------------------------------------
  | Verify requester can manage project members
  |--------------------------------------------------------------------------
  */

  await verifyProjectManagementAccess({
    projectId,
    companyId,
    userId,
  });

  /*
  |--------------------------------------------------------------------------
  | Remove membership
  |--------------------------------------------------------------------------
  */

  const result = await pool.query(
    `
    DELETE FROM project_members pm

    USING projects p

    WHERE pm.id = $1
      AND pm.project_id = $2
      AND p.id = pm.project_id
      AND p.company_id = $3

    RETURNING
      pm.id,
      pm.company_member_id,
      pm.project_id,
      pm.role
    `,
    [
      projectMemberId,
      projectId,
      companyId,
    ]
  );

  return result.rows[0] || null;
}

/*
|--------------------------------------------------------------------------
| GET PROJECT MEMBER BY ID
|--------------------------------------------------------------------------
*/

async function getProjectMemberById(
  memberId,
  projectId,
  companyId
) {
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

    INNER JOIN company_members cm
      ON cm.id = pm.company_member_id

    INNER JOIN users u
      ON u.id = cm.user_id

    INNER JOIN projects p
      ON p.id = pm.project_id

    WHERE pm.id = $1
      AND pm.project_id = $2
      AND p.company_id = $3

    LIMIT 1
    `,
    [
      memberId,
      projectId,
      companyId,
    ]
  );

  return result.rows[0] || null;
}