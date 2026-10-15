import { loadCompanyAccess, isBillingRecoveryPath } from "../services/companyAccess.js";
import pool from "../config/database.js";

import {
  verifyAccessToken,
} from "../utils/jwt.js";


/* =========================================================
   AUTHENTICATE
========================================================= */

export async function authenticate(
  req,
  res,
  next
) {
  try {
    const authorization =
      req.headers.authorization;

    /* -------------------------------------------------------
       CHECK HEADER
    ------------------------------------------------------- */

    if (!authorization) {
      return res.status(401).json({
        success: false,

        message:
          "Authentication required.",

        code:
          "AUTHENTICATION_REQUIRED",
      });
    }

    const parts =
      authorization
        .trim()
        .split(/\s+/);

    if (
      parts.length !== 2
    ) {
      return res.status(401).json({
        success: false,

        message:
          "Invalid authorization header.",

        code:
          "INVALID_AUTH_HEADER",
      });
    }

    const [
      scheme,
      token,
    ] = parts;

    if (
      scheme.toLowerCase() !==
        "bearer" ||
      !token
    ) {
      return res.status(401).json({
        success: false,

        message:
          "Invalid authorization header.",

        code:
          "INVALID_AUTH_HEADER",
      });
    }

    /* -------------------------------------------------------
       VERIFY JWT
    ------------------------------------------------------- */

    let decoded;

    try {
      decoded =
        verifyAccessToken(
          token
        );
    } catch (error) {
      if (
        error?.name ===
        "TokenExpiredError"
      ) {
        return res.status(401).json({
          success: false,

          message:
            "Your session has expired. Please sign in again.",

          code:
            "TOKEN_EXPIRED",
        });
      }

      if (
        error?.name ===
        "JsonWebTokenError"
      ) {
        return res.status(401).json({
          success: false,

          message:
            "Invalid authentication token.",

          code:
            "INVALID_TOKEN",
        });
      }

      throw error;
    }

    /* -------------------------------------------------------
       VALIDATE TOKEN IDENTITY
    ------------------------------------------------------- */

    if (
      !decoded?.userId ||
      !decoded?.companyId
    ) {
      return res.status(401).json({
        success: false,

        message:
          "Authentication token is missing required account information.",

        code:
          "INVALID_TOKEN_PAYLOAD",
      });
    }

    /* -------------------------------------------------------
       RESOLVE CURRENT MEMBERSHIP
    ------------------------------------------------------- */

    const result =
      await pool.query(
        `
        SELECT
          u.id,
          u.first_name,
          u.last_name,
          u.email,
          u.phone,
          u.avatar_url,
          u.is_active AS user_is_active,

          c.id AS company_id,
          c.name AS company_name,
          c.email AS company_email,
          c.phone AS company_phone,
          c.address AS company_address,

          cm.id AS company_member_id,
          cm.role_id,

          r.name AS role_name,
          r.description AS role_description

        FROM users u

        INNER JOIN company_members cm
          ON cm.user_id = u.id

        INNER JOIN companies c
          ON c.id = cm.company_id

        INNER JOIN roles r
          ON r.id = cm.role_id

        WHERE u.id = $1
          AND c.id = $2

        LIMIT 1
        `,
        [
          decoded.userId,
          decoded.companyId,
        ]
      );

    /* -------------------------------------------------------
       MEMBERSHIP NOT FOUND
    ------------------------------------------------------- */

    if (
      result.rows.length === 0
    ) {
      return res.status(401).json({
        success: false,

        message:
          "Your account or company membership could not be found.",

        code:
          "ACCOUNT_NOT_FOUND",
      });
    }

    const account =
      result.rows[0];

    /* -------------------------------------------------------
       USER ACTIVE
    ------------------------------------------------------- */

    if (
      !account.user_is_active
    ) {
      return res.status(403).json({
        success: false,

        message:
          "Your account has been deactivated.",

        code:
          "ACCOUNT_DEACTIVATED",
      });
    }

    /* -------------------------------------------------------
       NORMALIZE ROLE
    ------------------------------------------------------- */

    const role =
      String(
        account.role_name ||
          ""
      )
        .trim()
        .toLowerCase();

    if (!role) {
      return res.status(403).json({
        success: false,

        message:
          "Your account does not have a valid role.",

        code:
          "ROLE_NOT_CONFIGURED",
      });
    }

    /* -------------------------------------------------------
       ATTACH AUTH CONTEXT
    ------------------------------------------------------- */

    req.user = {
      id:
        account.id,

      companyId:
        account.company_id,

      companyMemberId:
        account.company_member_id,

      roleId:
        account.role_id,

      role,

      roleName:
        role,

      firstName:
        account.first_name,

      lastName:
        account.last_name,

      email:
        account.email,

      phone:
        account.phone,

      avatarUrl:
        account.avatar_url,

      companyName:
        account.company_name,

      companyEmail:
        account.company_email,

      companyPhone:
        account.company_phone,

      companyAddress:
        account.company_address,
    };

    // Enforce paid-through access for Gumroad-linked companies on protected writes.
    // Other providers and unprovisioned demo companies retain their existing policy.
    // Allow reads and payment endpoints so expired customers can export data and renew.
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) &&
        !req.originalUrl.startsWith("/api/payments/")) {
      const billing = await pool.query(
        `SELECT status, current_period_end
           FROM subscriptions
          WHERE company_id = $1 AND provider = 'gumroad'
          ORDER BY created_at DESC LIMIT 1`,
        [account.company_id]
      );
      const subscription = billing.rows[0];
      if (subscription) {
        const paidUntil = subscription.current_period_end &&
          new Date(subscription.current_period_end).getTime();
        const active = ["active", "trialing", "past_due", "cancelled"].includes(
          String(subscription.status || "").toLowerCase()
        ) && Number.isFinite(paidUntil) && paidUntil > Date.now();
        if (!active) {
          return res.status(402).json({
            success: false,
            code: "SUBSCRIPTION_ACCESS_EXPIRED",
            message: "Your company subscription has expired. Renew to make changes.",
          });
        }
      }
    }

    if (!isBillingRecoveryPath(req.originalUrl.split("?")[0])) {
      req.entitlement = await loadCompanyAccess(pool, req.user.companyId);
      if (!req.entitlement.allowed) return res.status(402).json({success:false,
        code:"SUBSCRIPTION_REQUIRED",message:"Renew your company subscription to continue."});
    }

    next();
  } catch (error) {
    console.error(
      "Authentication error:",
      error
    );

    return res.status(401).json({
      success: false,

      message:
        "Unable to authenticate your session.",

      code:
        "AUTHENTICATION_FAILED",
    });
  }
}


/* =========================================================
   AUTHORIZE ROLES
========================================================= */

export function authorize(
  ...allowedRoles
) {
  const normalizedRoles =
    allowedRoles
      .flat()
      .filter(Boolean)
      .map(
        (role) =>
          String(role)
            .trim()
            .toLowerCase()
      );

  return (
    req,
    res,
    next
  ) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,

        message:
          "Authentication required.",

        code:
          "AUTHENTICATION_REQUIRED",
      });
    }

    if (
      normalizedRoles.length ===
      0
    ) {
      return res.status(500).json({
        success: false,

        message:
          "Authorization roles are not configured.",

        code:
          "AUTHORIZATION_MISCONFIGURED",
      });
    }

    const userRole =
      String(
        req.user.role || ""
      )
        .trim()
        .toLowerCase();

    if (
      !normalizedRoles.includes(
        userRole
      )
    ) {
      return res.status(403).json({
        success: false,

        message:
          "You do not have permission to perform this action.",

        code:
          "INSUFFICIENT_PERMISSIONS",
      });
    }

    next();
  };
}


/* =========================================================
   AUTHORIZE PROJECT
========================================================= */

/*
|--------------------------------------------------------------------------
| Resource-Level Project Authorization
|--------------------------------------------------------------------------
|
| This middleware verifies that the authenticated user can
| access the specific project in req.params.id or
| req.params.projectId.
|
| Rules:
|
| 1. Owner/admin:
|    Company-wide access.
|
| 2. Other company members:
|    Must be assigned to the project through
|    project_members.
|
| 3. Optional required project roles:
|    authorizeProject("project_manager")
|
|    means the user must be a project member AND have
|    project_members.role = "project_manager".
|
|--------------------------------------------------------------------------
*/

export function authorizeProject(
  ...requiredProjectRoles
) {
  const normalizedRequiredRoles =
    requiredProjectRoles
      .flat()
      .filter(Boolean)
      .map(
        (role) =>
          String(role)
            .trim()
            .toLowerCase()
      );

  return async (
    req,
    res,
    next
  ) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,

          message:
            "Authentication required.",

          code:
            "AUTHENTICATION_REQUIRED",
        });
      }

      /*
      |--------------------------------------------------------------------------
      | Resolve project ID
      |--------------------------------------------------------------------------
      */

      const projectId =
        req.params.id ||
        req.params.projectId;

      if (!projectId) {
        return res.status(400).json({
          success: false,

          message:
            "Project ID is required.",

          code:
            "PROJECT_ID_REQUIRED",
        });
      }

      /*
      |--------------------------------------------------------------------------
      | Company-level administrators
      |--------------------------------------------------------------------------
      |
      | Owners/admins have access to every project inside
      | their own company.
      |
      */

      const companyRole =
        String(
          req.user.role || ""
        )
          .trim()
          .toLowerCase();

      if (
        companyRole === "owner" ||
        companyRole === "admin"
      ) {
        const projectResult =
          await pool.query(
            `
            SELECT
              id,
              company_id,
              name
            FROM projects
            WHERE id = $1
              AND company_id = $2
            LIMIT 1
            `,
            [
              projectId,
              req.user.companyId,
            ]
          );

        if (
          projectResult.rows.length ===
          0
        ) {
          return res.status(404).json({
            success: false,

            message:
              "Project not found.",

            code:
              "PROJECT_NOT_FOUND",
          });
        }

        /*
        |--------------------------------------------------------------------------
        | Attach project context
        |--------------------------------------------------------------------------
        */

        req.project = {
          id:
            projectResult.rows[0].id,

          companyId:
            projectResult.rows[0].company_id,

          name:
            projectResult.rows[0].name,

          projectMemberId:
            null,

          role:
            companyRole,
        };

        next();
        return;
      }

      /*
      |--------------------------------------------------------------------------
      | Regular company member
      |--------------------------------------------------------------------------
      |
      | Must belong to the project through project_members.
      |
      */

      const result =
        await pool.query(
          `
          SELECT
            p.id AS project_id,
            p.company_id,
            p.name AS project_name,

            pm.id AS project_member_id,
            pm.role AS project_role

          FROM projects p

          INNER JOIN project_members pm
            ON pm.project_id = p.id

          INNER JOIN company_members cm
            ON cm.id = pm.company_member_id

          INNER JOIN users u
            ON u.id = cm.user_id

          WHERE p.id = $1
            AND p.company_id = $2
            AND cm.company_id = $2
            AND cm.user_id = $3
            AND u.is_active = TRUE

          LIMIT 1
          `,
          [
            projectId,
            req.user.companyId,
            req.user.id,
          ]
        );

      /*
      |--------------------------------------------------------------------------
      | Project access denied
      |--------------------------------------------------------------------------
      */

      if (
        result.rows.length === 0
      ) {
        /*
        |--------------------------------------------------------------------------
        | Determine whether project exists in company
        |--------------------------------------------------------------------------
        */

        const projectExists =
          await pool.query(
            `
            SELECT id
            FROM projects
            WHERE id = $1
              AND company_id = $2
            LIMIT 1
            `,
            [
              projectId,
              req.user.companyId,
            ]
          );

        if (
          projectExists.rows.length ===
          0
        ) {
          return res.status(404).json({
            success: false,

            message:
              "Project not found.",

            code:
              "PROJECT_NOT_FOUND",
          });
        }

        return res.status(403).json({
          success: false,

          message:
            "You do not have access to this project.",

          code:
            "PROJECT_ACCESS_DENIED",
        });
      }

      const project =
        result.rows[0];

      const projectRole =
        String(
          project.project_role ||
            ""
        )
          .trim()
          .toLowerCase();

      /*
      |--------------------------------------------------------------------------
      | Required project role
      |--------------------------------------------------------------------------
      */

      if (
        normalizedRequiredRoles.length >
        0
      ) {
        if (
          !normalizedRequiredRoles.includes(
            projectRole
          )
        ) {
          return res.status(403).json({
            success: false,

            message:
              "You do not have the required project role for this action.",

            code:
              "PROJECT_ROLE_REQUIRED",
          });
        }
      }

      /*
      |--------------------------------------------------------------------------
      | Attach project authorization context
      |--------------------------------------------------------------------------
      */

      req.project = {
        id:
          project.project_id,

        companyId:
          project.company_id,

        name:
          project.project_name,

        projectMemberId:
          project.project_member_id,

        role:
          projectRole,
      };

      next();
    } catch (error) {
      console.error(
        "Project authorization error:",
        error
      );

      return res.status(500).json({
        success: false,

        message:
          "Unable to verify project access.",

        code:
          "PROJECT_AUTHORIZATION_FAILED",
      });
    }
  };
}


/* =========================================================
   AUTHORIZE PROJECT MANAGER ACTION
========================================================= */

/*
|--------------------------------------------------------------------------
| Project Manager Action Authorization
|--------------------------------------------------------------------------
|
| This is specifically for project-level MUTATIONS where
| the company role must be allowed to make changes.
|
| Allowed company roles:
|
|   owner
|   admin
|   project_manager
|
| Rules:
|
| OWNER:
|   Can mutate any project belonging to the company.
|
| ADMIN:
|   Can mutate any project belonging to the company.
|
| PROJECT MANAGER:
|   Must:
|     1. Have company role = project_manager.
|     2. Belong to the requested project.
|     3. Have project_members.role = project_manager.
|
| CLIENT:
|   DENIED
|
| SITE ENGINEER:
|   DENIED
|
| WORKER:
|   DENIED
|
|--------------------------------------------------------------------------
*/

export async function authorizeProjectManagerAction(
  req,
  res,
  next
) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,

        message:
          "Authentication required.",

        code:
          "AUTHENTICATION_REQUIRED",
      });
    }

    const companyRole =
      String(
        req.user.role || ""
      )
        .trim()
        .toLowerCase();

    const allowedCompanyRoles = [
      "owner",
      "admin",
      "project_manager",
    ];

    /*
      |--------------------------------------------------------------------------
      | Company-level permission
      |--------------------------------------------------------------------------
      */

    if (
      !allowedCompanyRoles.includes(
        companyRole
      )
    ) {
      return res.status(403).json({
        success: false,

        message:
          "You do not have permission to perform this action.",

        code:
          "INSUFFICIENT_PERMISSIONS",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Resolve project ID
    |--------------------------------------------------------------------------
    */

    const projectId =
      req.params.id ||
      req.params.projectId;

    if (!projectId) {
      return res.status(400).json({
        success: false,

        message:
          "Project ID is required.",

        code:
          "PROJECT_ID_REQUIRED",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Owner / Admin
    |--------------------------------------------------------------------------
    |
    | They can manage any project belonging to their company.
    |
    */

    if (
      companyRole === "owner" ||
      companyRole === "admin"
    ) {
      return authorizeProject()(
        req,
        res,
        next
      );
    }

    /*
    |--------------------------------------------------------------------------
    | Project Manager
    |--------------------------------------------------------------------------
    |
    | A project manager must be assigned to the specific
    | project with project_members.role = project_manager.
    |
    */

    const result =
      await pool.query(
        `
        SELECT
          p.id AS project_id,
          p.company_id,
          p.name AS project_name,

          pm.id AS project_member_id,
          pm.role AS project_role

        FROM projects p

        INNER JOIN project_members pm
          ON pm.project_id = p.id

        INNER JOIN company_members cm
          ON cm.id = pm.company_member_id

        INNER JOIN users u
          ON u.id = cm.user_id

        WHERE p.id = $1
          AND p.company_id = $2
          AND cm.company_id = $2
          AND cm.user_id = $3
          AND u.is_active = TRUE
          AND LOWER(TRIM(pm.role)) = 'project_manager'

        LIMIT 1
        `,
        [
          projectId,
          req.user.companyId,
          req.user.id,
        ]
      );

    /*
    |--------------------------------------------------------------------------
    | Project manager does not have management access
    |--------------------------------------------------------------------------
    */

    if (
      result.rows.length === 0
    ) {
      /*
      |--------------------------------------------------------------------------
      | Check if project exists
      |--------------------------------------------------------------------------
      */

      const projectExists =
        await pool.query(
          `
          SELECT id
          FROM projects
          WHERE id = $1
            AND company_id = $2
          LIMIT 1
          `,
          [
            projectId,
            req.user.companyId,
          ]
        );

      if (
        projectExists.rows.length ===
        0
      ) {
        return res.status(404).json({
          success: false,

          message:
            "Project not found.",

          code:
            "PROJECT_NOT_FOUND",
        });
      }

      return res.status(403).json({
        success: false,

        message:
          "You are not authorized to manage this project.",

        code:
          "PROJECT_MANAGEMENT_ACCESS_DENIED",
      });
    }

    const project =
      result.rows[0];

    /*
    |--------------------------------------------------------------------------
    | Attach project context
    |--------------------------------------------------------------------------
    */

    req.project = {
      id:
        project.project_id,

      companyId:
        project.company_id,

      name:
        project.project_name,

      projectMemberId:
        project.project_member_id,

      role:
        "project_manager",
    };

    next();
  } catch (error) {
    console.error(
      "Project manager authorization error:",
      error
    );

    return res.status(500).json({
      success: false,

      message:
        "Unable to verify project management permissions.",

      code:
        "PROJECT_MANAGER_AUTHORIZATION_FAILED",
    });
  }
}


/* =========================================================
   ROLE HELPERS
========================================================= */

export function requireOwner(
  req,
  res,
  next
) {
  return authorize(
    "owner"
  )(
    req,
    res,
    next
  );
}


export function requireAdmin(
  req,
  res,
  next
) {
  return authorize(
    "owner",
    "admin"
  )(
    req,
    res,
    next
  );
}


export function requireProjectManager(
  req,
  res,
  next
) {
  return authorize(
    "project_manager"
  )(
    req,
    res,
    next
  );
}


export function requireSiteEngineer(
  req,
  res,
  next
) {
  return authorize(
    "site_engineer"
  )(
    req,
    res,
    next
  );
}


export function requireWorker(
  req,
  res,
  next
) {
  return authorize(
    "worker"
  )(
    req,
    res,
    next
  );
}


export function requireClient(
  req,
  res,
  next
) {
  return authorize(
    "client"
  )(
    req,
    res,
    next
  );
}
