import bcrypt from "bcryptjs";
import crypto from "crypto";

import pool from "../config/database.js";

import {
  sendCompanyInvitationEmail,
} from "./emailService.js";

import {
  generateAccessToken,
} from "../utils/jwt.js";

/* =========================================================
   CONFIGURATION
========================================================= */

const INVITATION_EXPIRY_DAYS = 7;

/* =========================================================
   HELPERS
========================================================= */

function createError(
  message,
  statusCode,
  code = null
) {
  const error = new Error(message);

  error.statusCode = statusCode;

  if (code) {
    error.code = code;
  }

  return error;
}

function normalizeToken(token) {
  if (
    typeof token !== "string" ||
    !token.trim()
  ) {
    return null;
  }

  return token.trim();
}

function hashInvitationToken(token) {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
}

function generateInvitationToken() {
  return crypto
    .randomBytes(32)
    .toString("hex");
}

function normalizePassword(password) {
  return String(password || "");
}

/* =========================================================
   VALIDATE INVITATION
========================================================= */

export async function validateInvitation(
  token
) {
  const normalizedToken =
    normalizeToken(token);

  if (!normalizedToken) {
    throw createError(
      "Invitation token is required.",
      400,
      "INVITATION_TOKEN_REQUIRED"
    );
  }

  const tokenHash =
    hashInvitationToken(
      normalizedToken
    );

  const result =
    await pool.query(
      `
      SELECT
        ci.id,
        ci.company_id,
        ci.user_id,
        ci.role_id,
        ci.expires_at,
        ci.accepted_at,
        ci.revoked_at,

        u.first_name,
        u.last_name,
        u.email,
        u.is_active,

        c.name AS company_name,

        r.name AS role_name,
        r.description AS role_description

      FROM company_invitations ci

      INNER JOIN users u
        ON u.id = ci.user_id

      INNER JOIN companies c
        ON c.id = ci.company_id

      INNER JOIN roles r
        ON r.id = ci.role_id

      WHERE ci.token_hash = $1

      LIMIT 1
      `,
      [tokenHash]
    );

  if (
    result.rows.length === 0
  ) {
    throw createError(
      "This invitation is invalid or no longer available.",
      404,
      "INVITATION_NOT_FOUND"
    );
  }

  const invitation =
    result.rows[0];

  /* -------------------------------------------------------
     ALREADY ACCEPTED
  ------------------------------------------------------- */

  if (
    invitation.accepted_at
  ) {
    throw createError(
      "This invitation has already been accepted.",
      409,
      "INVITATION_ALREADY_ACCEPTED"
    );
  }

  /* -------------------------------------------------------
     REVOKED
  ------------------------------------------------------- */

  if (
    invitation.revoked_at
  ) {
    throw createError(
      "This invitation has been revoked.",
      410,
      "INVITATION_REVOKED"
    );
  }

  /* -------------------------------------------------------
     EXPIRED
  ------------------------------------------------------- */

  if (
    new Date(
      invitation.expires_at
    ).getTime() <= Date.now()
  ) {
    throw createError(
      "This invitation has expired. Please ask the company administrator to send a new invitation.",
      410,
      "INVITATION_EXPIRED"
    );
  }

  /* -------------------------------------------------------
     ACCOUNT STATE
  ------------------------------------------------------- */

  if (
    invitation.is_active
  ) {
    /*
    |--------------------------------------------------------------------------
    | An already-active account should not normally have a pending
    | invitation. Treat this as an invalid invitation state rather
    | than allowing password replacement.
    |--------------------------------------------------------------------------
    */

    throw createError(
      "This invitation is no longer available.",
      409,
      "INVITATION_ACCOUNT_ALREADY_ACTIVE"
    );
  }

  /* -------------------------------------------------------
     RETURN SAFE INVITATION INFORMATION
  ------------------------------------------------------- */

  return {
    id:
      invitation.id,

    email:
      invitation.email,

    firstName:
      invitation.first_name,

    lastName:
      invitation.last_name,

    company: {
      id:
        invitation.company_id,

      name:
        invitation.company_name,
    },

    role: {
      id:
        invitation.role_id,

      name:
        invitation.role_name,

      description:
        invitation.role_description,
    },

    expiresAt:
      invitation.expires_at,
  };
}

/* =========================================================
   ACCEPT INVITATION
========================================================= */

export async function acceptInvitation({
  token,
  password,
  confirmPassword,
}) {
  const normalizedToken =
    normalizeToken(token);

  if (!normalizedToken) {
    throw createError(
      "Invitation token is required.",
      400,
      "INVITATION_TOKEN_REQUIRED"
    );
  }

  const normalizedPassword =
    normalizePassword(password);

  const normalizedConfirmPassword =
    normalizePassword(
      confirmPassword
    );

  /* -------------------------------------------------------
     PASSWORD VALIDATION
  ------------------------------------------------------- */

  if (
    normalizedPassword.length < 8
  ) {
    throw createError(
      "Password must be at least 8 characters long.",
      400,
      "PASSWORD_TOO_SHORT"
    );
  }

  if (
    normalizedPassword.length > 128
  ) {
    throw createError(
      "Password must not exceed 128 characters.",
      400,
      "PASSWORD_TOO_LONG"
    );
  }

  if (
    normalizedPassword !==
    normalizedConfirmPassword
  ) {
    throw createError(
      "Passwords do not match.",
      400,
      "PASSWORDS_DO_NOT_MATCH"
    );
  }

  const tokenHash =
    hashInvitationToken(
      normalizedToken
    );

  const client =
    await pool.connect();

  try {
    await client.query(
      "BEGIN"
    );

    /* -------------------------------------------------------
       LOCK INVITATION
    ------------------------------------------------------- */

    const invitationResult =
      await client.query(
        `
        SELECT
          ci.id,
          ci.company_id,
          ci.user_id,
          ci.role_id,
          ci.expires_at,
          ci.accepted_at,
          ci.revoked_at

        FROM company_invitations ci

        WHERE ci.token_hash = $1

        FOR UPDATE
        `,
        [tokenHash]
      );

    if (
      invitationResult.rows.length ===
      0
    ) {
      throw createError(
        "This invitation is invalid or no longer available.",
        404,
        "INVITATION_NOT_FOUND"
      );
    }

    const invitation =
      invitationResult.rows[0];

    /* -------------------------------------------------------
       ACCEPTED
    ------------------------------------------------------- */

    if (
      invitation.accepted_at
    ) {
      throw createError(
        "This invitation has already been accepted.",
        409,
        "INVITATION_ALREADY_ACCEPTED"
      );
    }

    /* -------------------------------------------------------
       REVOKED
    ------------------------------------------------------- */

    if (
      invitation.revoked_at
    ) {
      throw createError(
        "This invitation has been revoked.",
        410,
        "INVITATION_REVOKED"
      );
    }

    /* -------------------------------------------------------
       EXPIRED
    ------------------------------------------------------- */

    if (
      new Date(
        invitation.expires_at
      ).getTime() <= Date.now()
    ) {
      throw createError(
        "This invitation has expired. Please ask the company administrator to send a new invitation.",
        410,
        "INVITATION_EXPIRED"
      );
    }

    /* -------------------------------------------------------
       LOCK USER
    ------------------------------------------------------- */

    const userResult =
      await client.query(
        `
        SELECT
          id,
          first_name,
          last_name,
          email,
          phone,
          avatar_url,
          is_active

        FROM users

        WHERE id = $1

        FOR UPDATE
        `,
        [invitation.user_id]
      );

    if (
      userResult.rows.length ===
      0
    ) {
      throw createError(
        "The invited account could not be found.",
        404,
        "INVITED_USER_NOT_FOUND"
      );
    }

    const user =
      userResult.rows[0];

    /* -------------------------------------------------------
       ACCOUNT ALREADY ACTIVE
    ------------------------------------------------------- */

    if (
      user.is_active
    ) {
      throw createError(
        "This invitation has already been completed.",
        409,
        "INVITATION_ALREADY_COMPLETED"
      );
    }

    /* -------------------------------------------------------
       VERIFY COMPANY MEMBERSHIP
    ------------------------------------------------------- */

    const memberResult =
      await client.query(
        `
        SELECT
          id,
          company_id,
          user_id,
          role_id

        FROM company_members

        WHERE company_id = $1
          AND user_id = $2

        LIMIT 1
        `,
        [
          invitation.company_id,
          invitation.user_id,
        ]
      );

    if (
      memberResult.rows.length ===
      0
    ) {
      /*
      |--------------------------------------------------------------------------
      | The invitation service normally creates the membership before
      | sending the invitation.
      |
      | If the membership was removed while the invitation was pending,
      | we recreate it using the role attached to the invitation.
      |--------------------------------------------------------------------------
      */

      await client.query(
        `
        INSERT INTO company_members (
          company_id,
          user_id,
          role_id
        )
        VALUES ($1, $2, $3)
        `,
        [
          invitation.company_id,
          invitation.user_id,
          invitation.role_id,
        ]
      );
    }

    /* -------------------------------------------------------
       HASH NEW PASSWORD
    ------------------------------------------------------- */

    const passwordHash =
      await bcrypt.hash(
        normalizedPassword,
        12
      );

    /* -------------------------------------------------------
       ACTIVATE USER
    ------------------------------------------------------- */

    await client.query(
      `
      UPDATE users

      SET
        password_hash = $1,
        is_active = TRUE,
        updated_at = NOW()

      WHERE id = $2
      `,
      [
        passwordHash,
        invitation.user_id,
      ]
    );

    /* -------------------------------------------------------
       MARK INVITATION ACCEPTED
    ------------------------------------------------------- */

    await client.query(
      `
      UPDATE company_invitations

      SET
        accepted_at = NOW()

      WHERE id = $1
        AND accepted_at IS NULL
        AND revoked_at IS NULL
      `,
      [invitation.id]
    );

    /* -------------------------------------------------------
       LOAD COMPANY
    ------------------------------------------------------- */

    const companyResult =
      await client.query(
        `
        SELECT
          id,
          name,
          email,
          phone,
          address

        FROM companies

        WHERE id = $1

        LIMIT 1
        `,
        [invitation.company_id]
      );

    if (
      companyResult.rows.length ===
      0
    ) {
      throw createError(
        "The company associated with this invitation could not be found.",
        404,
        "COMPANY_NOT_FOUND"
      );
    }

    const company =
      companyResult.rows[0];

    /* -------------------------------------------------------
       LOAD ROLE
    ------------------------------------------------------- */

    const roleResult =
      await client.query(
        `
        SELECT
          id,
          name,
          description

        FROM roles

        WHERE id = $1

        LIMIT 1
        `,
        [invitation.role_id]
      );

    if (
      roleResult.rows.length ===
      0
    ) {
      throw createError(
        "The role associated with this invitation could not be found.",
        500,
        "ROLE_NOT_FOUND"
      );
    }

    const role =
      roleResult.rows[0];

    await client.query(
      "COMMIT"
    );

    /* -------------------------------------------------------
       GENERATE AUTHENTICATION TOKEN
    ------------------------------------------------------- */

    const authToken =
      generateAccessToken({
        userId: invitation.user_id,
        companyId: invitation.company_id,
        roleId: invitation.role_id,
        role: String(role.name || "").trim().toLowerCase(),
      });

    /* -------------------------------------------------------
       RETURN SUCCESS
    ------------------------------------------------------- */

    return {
      token: authToken,
      user: {
        id:
          user.id,

        firstName:
          user.first_name,

        lastName:
          user.last_name,

        email:
          user.email,

        phone:
          user.phone,

        avatarUrl:
          user.avatar_url,

        isActive:
          true,
      },

      company: {
        id:
          company.id,

        name:
          company.name,

        email:
          company.email,

        phone:
          company.phone,

        address:
          company.address,
      },

      role: {
        id:
          role.id,

        name:
          String(
            role.name || ""
          )
            .trim()
            .toLowerCase(),

        description:
          role.description,
      },
    };
  } catch (error) {
    try {
      await client.query(
        "ROLLBACK"
      );
    } catch (rollbackError) {
      console.error(
        "Invitation acceptance rollback failed:",
        rollbackError
      );
    }

    throw error;
  } finally {
    client.release();
  }
}

/* =========================================================
   RESEND INVITATION
========================================================= */

export async function resendCompanyInvitation({
  companyId,
  companyMemberId,
}) {
  const client =
    await pool.connect();

  let emailData = null;

  try {
    await client.query(
      "BEGIN"
    );

    /* -------------------------------------------------------
       FIND COMPANY MEMBER
    ------------------------------------------------------- */

    const memberResult =
      await client.query(
        `
        SELECT
          cm.id AS company_member_id,
          cm.company_id,
          cm.user_id,

          u.first_name,
          u.last_name,
          u.email,
          u.is_active,

          c.name AS company_name,

          r.id AS role_id,
          r.name AS role_name

        FROM company_members cm

        INNER JOIN users u
          ON u.id = cm.user_id

        INNER JOIN companies c
          ON c.id = cm.company_id

        INNER JOIN roles r
          ON r.id = cm.role_id

        WHERE cm.id = $1
          AND cm.company_id = $2

        FOR UPDATE OF cm

        `,
        [
          companyMemberId,
          companyId,
        ]
      );

    if (
      memberResult.rows.length ===
      0
    ) {
      throw createError(
        "Company member not found.",
        404,
        "COMPANY_MEMBER_NOT_FOUND"
      );
    }

    const member =
      memberResult.rows[0];

    /* -------------------------------------------------------
       ACTIVE ACCOUNT
    ------------------------------------------------------- */

    if (
      member.is_active
    ) {
      throw createError(
        "This account is already active and does not require an invitation.",
        409,
        "ACCOUNT_ALREADY_ACTIVE"
      );
    }

    /* -------------------------------------------------------
       VERIFY EXISTING PENDING INVITATION
    ------------------------------------------------------- */

    const pendingResult =
      await client.query(
        `
        SELECT
          id,
          expires_at

        FROM company_invitations

        WHERE company_id = $1
          AND user_id = $2
          AND accepted_at IS NULL
          AND revoked_at IS NULL

        ORDER BY created_at DESC

        LIMIT 1

        FOR UPDATE
        `,
        [
          companyId,
          member.user_id,
        ]
      );

    if (
      pendingResult.rows.length ===
      0
    ) {
      throw createError(
        "There is no pending invitation for this member.",
        409,
        "NO_PENDING_INVITATION"
      );
    }

    /* -------------------------------------------------------
       REVOKE CURRENT INVITATION
    ------------------------------------------------------- */

    await client.query(
      `
      UPDATE company_invitations

      SET
        revoked_at = NOW()

      WHERE company_id = $1
        AND user_id = $2
        AND accepted_at IS NULL
        AND revoked_at IS NULL
      `,
      [
        companyId,
        member.user_id,
      ]
    );

    /* -------------------------------------------------------
       GENERATE NEW TOKEN
    ------------------------------------------------------- */

    const rawToken =
      generateInvitationToken();

    const tokenHash =
      hashInvitationToken(
        rawToken
      );

    const expiresAt =
      new Date(
        Date.now() +
          INVITATION_EXPIRY_DAYS *
            24 *
            60 *
            60 *
            1000
      );

    /* -------------------------------------------------------
       CREATE NEW INVITATION
    ------------------------------------------------------- */

    await client.query(
      `
      INSERT INTO company_invitations (
        company_id,
        user_id,
        role_id,
        token_hash,
        expires_at
      )

      VALUES (
        $1,
        $2,
        $3,
        $4,
        $5
      )
      `,
      [
        companyId,
        member.user_id,
        member.role_id,
        tokenHash,
        expiresAt,
      ]
    );

    /* -------------------------------------------------------
       FRONTEND URL
    ------------------------------------------------------- */

    const frontendUrl =
      process.env.FRONTEND_URL?.replace(
        /\/+$/,
        ""
      );

    if (!frontendUrl) {
      throw createError(
        "FRONTEND_URL is not configured.",
        500,
        "FRONTEND_URL_NOT_CONFIGURED"
      );
    }

    const invitationUrl =
      `${frontendUrl}/accept-invitation?token=${encodeURIComponent(
        rawToken
      )}`;

    emailData = {
      recipientEmail:
        member.email,

      recipientName:
        `${member.first_name} ${member.last_name}`.trim(),

      companyName:
        member.company_name,

      roleName:
        member.role_name,

      invitationUrl,

      expiresInDays:
        INVITATION_EXPIRY_DAYS,
    };

    await client.query(
      "COMMIT"
    );

    /* -------------------------------------------------------
       SEND EMAIL AFTER COMMIT
    ------------------------------------------------------- */

    try {
      await sendCompanyInvitationEmail(
        emailData
      );
    } catch (emailError) {
      console.error(
        "Resent company invitation email failed:",
        emailError
      );

      const error =
        new Error(
          "The invitation was regenerated, but the email could not be sent."
        );

      error.statusCode = 502;
      error.code =
        "INVITATION_EMAIL_FAILED";

      throw error;
    }

    return {
      invitationEmailSent:
        true,

      expiresAt,
    };
  } catch (error) {
    try {
      await client.query(
        "ROLLBACK"
      );
    } catch (rollbackError) {
      console.error(
        "Invitation resend rollback failed:",
        rollbackError
      );
    }

    throw error;
  } finally {
    client.release();
  }
}