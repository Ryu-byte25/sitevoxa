import { loadCompanyAccess } from "../services/companyAccess.js";

import pool from "../config/database.js";

import {
  verifyAccessToken,
} from "../utils/jwt.js";


/*
|--------------------------------------------------------------------------
| SOCKET AUTHENTICATION
|--------------------------------------------------------------------------
|
| Authenticates a Socket.IO connection using the same JWT used by
| the normal SiteVoxa REST API.
|
| Expected client connection:
|
| io(API_URL, {
|   auth: {
|     token: "JWT_TOKEN"
|   }
| });
|
|--------------------------------------------------------------------------
*/

export async function authenticateSocket(
  socket,
  next
) {
  try {
    const token =
      socket.handshake?.auth?.token ||
      socket.handshake?.headers?.authorization
        ?.replace(/^Bearer\s+/i, "")
        ?.trim();

    if (!token) {
      const error =
        new Error(
          "Authentication required."
        );

      error.data = {
        code:
          "AUTHENTICATION_REQUIRED",
      };

      return next(error);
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
        const authError =
          new Error(
            "Your session has expired."
          );

        authError.data = {
          code:
            "TOKEN_EXPIRED",
        };

        return next(authError);
      }

      const authError =
        new Error(
          "Invalid authentication token."
        );

      authError.data = {
        code:
          "INVALID_TOKEN",
      };

      return next(authError);
    }


    /* -------------------------------------------------------
       VALIDATE TOKEN
    ------------------------------------------------------- */

    if (
      !decoded?.userId ||
      !decoded?.companyId
    ) {
      const error =
        new Error(
          "Authentication token is missing required account information."
        );

      error.data = {
        code:
          "INVALID_TOKEN_PAYLOAD",
      };

      return next(error);
    }


    /* -------------------------------------------------------
       RESOLVE CURRENT ACCOUNT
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


    if (
      result.rows.length ===
      0
    ) {
      const error =
        new Error(
          "Your account or company membership could not be found."
        );

      error.data = {
        code:
          "ACCOUNT_NOT_FOUND",
      };

      return next(error);
    }


    const account =
      result.rows[0];


    /* -------------------------------------------------------
       ACTIVE ACCOUNT
    ------------------------------------------------------- */

    if (
      !account.user_is_active
    ) {
      const error =
        new Error(
          "Your account has been deactivated."
        );

      error.data = {
        code:
          "ACCOUNT_DEACTIVATED",
      };

      return next(error);
    }


    /* -------------------------------------------------------
       ROLE
    ------------------------------------------------------- */

    const role =
      String(
        account.role_name ||
          ""
      )
        .trim()
        .toLowerCase();


    if (!role) {
      const error =
        new Error(
          "Your account does not have a valid role."
        );

      error.data = {
        code:
          "ROLE_NOT_CONFIGURED",
      };

      return next(error);
    }


    /* -------------------------------------------------------
       ATTACH USER TO SOCKET
    ------------------------------------------------------- */

    socket.user = {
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
    };


    if (!(await loadCompanyAccess(pool,socket.user.companyId)).allowed) {
      const error = new Error("SUBSCRIPTION_REQUIRED");
      error.data = { code:"SUBSCRIPTION_REQUIRED" };
      return next(error);
    }
    return next();
  } catch (error) {
    console.error(
      "Socket authentication error:",
      error
    );

    const authError =
      new Error(
        "Unable to authenticate socket connection."
      );

    authError.data = {
      code:
        "AUTHENTICATION_FAILED",
    };

    return next(authError);
  }
}
