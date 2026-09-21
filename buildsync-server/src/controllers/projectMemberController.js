import pool from "../config/database.js";

import {
  addProjectMember,
  getProjectMembers,
  updateProjectMember,
  removeProjectMember,
} from "../services/projectMemberService.js";

/*
|--------------------------------------------------------------------------
| ALLOWED PROJECT MEMBER ROLES
|--------------------------------------------------------------------------
*/

const allowedRoles = [
  "project_manager",
  "site_engineer",
  "worker",
  "client",
  "member",
];

/*
|--------------------------------------------------------------------------
| LIST COMPANY MEMBERS
|--------------------------------------------------------------------------
|
| Returns active company members who can be selected when
| assigning a client or project manager to a project.
|
| This endpoint is company-scoped.
|
|--------------------------------------------------------------------------
*/

export async function listCompanyMembers(req, res) {
  try {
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

        r.name AS role

      FROM company_members cm

      INNER JOIN users u
        ON u.id = cm.user_id

      INNER JOIN roles r
        ON r.id = cm.role_id

      WHERE cm.company_id = $1
        AND u.is_active = TRUE

        AND r.name IN (
          'client',
          'project_manager'
        )

      ORDER BY
        u.first_name ASC,
        u.last_name ASC
      `,
      [
        req.user.companyId,
      ]
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error(
      "List company members error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve company members.",
    });
  }
}

/*
|--------------------------------------------------------------------------
| ADD PROJECT MEMBER
|--------------------------------------------------------------------------
*/

export async function add(req, res) {
  try {
    const {
      projectId,
    } = req.params;

    const {
      companyMemberId,
      role,
    } = req.body;

    /*
    |--------------------------------------------------------------------------
    | Validate company member ID
    |--------------------------------------------------------------------------
    */

    if (!companyMemberId) {
      return res.status(400).json({
        success: false,
        message:
          "Company member ID is required.",
        code:
          "COMPANY_MEMBER_ID_REQUIRED",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Validate role
    |--------------------------------------------------------------------------
    */

    if (
      role &&
      !allowedRoles.includes(
        String(role)
          .trim()
          .toLowerCase()
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid project member role.",
        allowedRoles,
        code:
          "INVALID_PROJECT_MEMBER_ROLE",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Create project membership
    |--------------------------------------------------------------------------
    */

    const member =
      await addProjectMember({
        projectId,

        companyId:
          req.user.companyId,

        companyMemberId,

        role,

        /*
        |--------------------------------------------------------------------------
        | IMPORTANT
        |--------------------------------------------------------------------------
        | The service uses this to verify that the
        | authenticated user is allowed to manage
        | project members.
        |--------------------------------------------------------------------------
        */

        userId:
          req.user.id,
      });

    return res.status(201).json({
      success: true,

      message:
        "Project member added successfully.",

      data: member,
    });
  } catch (error) {
    console.error(
      "Add project member error:",
      error
    );

    /*
    |--------------------------------------------------------------------------
    | Duplicate membership
    |--------------------------------------------------------------------------
    */

    if (
      error.code === "23505"
    ) {
      return res.status(409).json({
        success: false,

        message:
          "This member is already assigned to the project.",

        code:
          "PROJECT_MEMBER_ALREADY_EXISTS",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Known service errors
    |--------------------------------------------------------------------------
    */

    if (error.statusCode) {
      return res.status(
        error.statusCode
      ).json({
        success: false,

        message:
          error.message,

        code:
          error.code ||
          "PROJECT_MEMBER_ERROR",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Unexpected error
    |--------------------------------------------------------------------------
    */

    return res.status(500).json({
      success: false,

      message:
        "Unable to add project member.",

      code:
        "PROJECT_MEMBER_CREATE_FAILED",
    });
  }
}

/*
|--------------------------------------------------------------------------
| LIST PROJECT MEMBERS
|--------------------------------------------------------------------------
*/

export async function list(req, res) {
  try {
    const {
      projectId,
    } = req.params;

    /*
    |--------------------------------------------------------------------------
    | The service now verifies that the requester has
    | access to this project before returning members.
    |--------------------------------------------------------------------------
    */

    const members =
      await getProjectMembers(
        projectId,

        req.user.companyId,

        req.user.id
      );

    return res.status(200).json({
      success: true,

      data: members,
    });
  } catch (error) {
    console.error(
      "List project members error:",
      error
    );

    /*
    |--------------------------------------------------------------------------
    | Known authorization/project errors
    |--------------------------------------------------------------------------
    */

    if (error.statusCode) {
      return res.status(
        error.statusCode
      ).json({
        success: false,

        message:
          error.message,

        code:
          error.code ||
          "PROJECT_MEMBER_ACCESS_ERROR",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Unexpected error
    |--------------------------------------------------------------------------
    */

    return res.status(500).json({
      success: false,

      message:
        "Unable to retrieve project members.",

      code:
        "PROJECT_MEMBER_LIST_FAILED",
    });
  }
}

/*
|--------------------------------------------------------------------------
| UPDATE PROJECT MEMBER
|--------------------------------------------------------------------------
*/

export async function update(req, res) {
  try {
    const {
      projectId,
      memberId,
    } = req.params;

    const {
      role,
    } = req.body;

    /*
    |--------------------------------------------------------------------------
    | Role required
    |--------------------------------------------------------------------------
    */

    if (!role) {
      return res.status(400).json({
        success: false,

        message:
          "Role is required.",

        code:
          "PROJECT_MEMBER_ROLE_REQUIRED",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Normalize role
    |--------------------------------------------------------------------------
    */

    const normalizedRole =
      String(role)
        .trim()
        .toLowerCase();

    /*
    |--------------------------------------------------------------------------
    | Validate role
    |--------------------------------------------------------------------------
    */

    if (
      !allowedRoles.includes(
        normalizedRole
      )
    ) {
      return res.status(400).json({
        success: false,

        message:
          "Invalid project member role.",

        allowedRoles,

        code:
          "INVALID_PROJECT_MEMBER_ROLE",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Update membership
    |--------------------------------------------------------------------------
    */

    const member =
      await updateProjectMember({
        projectMemberId:
          memberId,

        projectId,

        companyId:
          req.user.companyId,

        role:
          normalizedRole,

        /*
        |--------------------------------------------------------------------------
        | IMPORTANT
        |--------------------------------------------------------------------------
        | Used by the service to verify that the
        | authenticated user can manage this project.
        |--------------------------------------------------------------------------
        */

        userId:
          req.user.id,
      });

    /*
    |--------------------------------------------------------------------------
    | Member not found
    |--------------------------------------------------------------------------
    */

    if (!member) {
      return res.status(404).json({
        success: false,

        message:
          "Project member not found.",

        code:
          "PROJECT_MEMBER_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,

      message:
        "Project member updated successfully.",

      data: member,
    });
  } catch (error) {
    console.error(
      "Update project member error:",
      error
    );

    /*
    |--------------------------------------------------------------------------
    | Known service errors
    |--------------------------------------------------------------------------
    */

    if (error.statusCode) {
      return res.status(
        error.statusCode
      ).json({
        success: false,

        message:
          error.message,

        code:
          error.code ||
          "PROJECT_MEMBER_UPDATE_ERROR",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Unexpected error
    |--------------------------------------------------------------------------
    */

    return res.status(500).json({
      success: false,

      message:
        "Unable to update project member.",

      code:
        "PROJECT_MEMBER_UPDATE_FAILED",
    });
  }
}

/*
|--------------------------------------------------------------------------
| REMOVE PROJECT MEMBER
|--------------------------------------------------------------------------
*/

export async function remove(req, res) {
  try {
    const {
      projectId,
      memberId,
    } = req.params;

    /*
    |--------------------------------------------------------------------------
    | Remove membership
    |--------------------------------------------------------------------------
    */

    const member =
      await removeProjectMember({
        projectMemberId:
          memberId,

        projectId,

        companyId:
          req.user.companyId,

        /*
        |--------------------------------------------------------------------------
        | IMPORTANT
        |--------------------------------------------------------------------------
        | Used by the service to verify that the
        | authenticated user can manage this project.
        |--------------------------------------------------------------------------
        */

        userId:
          req.user.id,
      });

    /*
    |--------------------------------------------------------------------------
    | Member not found
    |--------------------------------------------------------------------------
    */

    if (!member) {
      return res.status(404).json({
        success: false,

        message:
          "Project member not found.",

        code:
          "PROJECT_MEMBER_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,

      message:
        "Project member removed successfully.",

      data: member,
    });
  } catch (error) {
    console.error(
      "Remove project member error:",
      error
    );

    /*
    |--------------------------------------------------------------------------
    | Known service errors
    |--------------------------------------------------------------------------
    */

    if (error.statusCode) {
      return res.status(
        error.statusCode
      ).json({
        success: false,

        message:
          error.message,

        code:
          error.code ||
          "PROJECT_MEMBER_REMOVE_ERROR",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Unexpected error
    |--------------------------------------------------------------------------
    */

    return res.status(500).json({
      success: false,

      message:
        "Unable to remove project member.",

      code:
        "PROJECT_MEMBER_REMOVE_FAILED",
    });
  }
}