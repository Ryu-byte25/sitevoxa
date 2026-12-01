import bcrypt from "bcryptjs";
import crypto from "crypto";

import pool from "../config/database.js";

import {
  sendCompanyInvitationEmail,
} from "./emailService.js";

const INVITATION_EXPIRY_DAYS = 7;

const normalizeEmail = (email) =>
  email.trim().toLowerCase();

const normalizeRole = (role) =>
  role?.trim().toLowerCase() || "worker";

const hashInvitationToken = (token) =>
  crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

const generateInvitationToken = () =>
  crypto.randomBytes(32).toString("hex");

const createError = (
  message,
  statusCode,
  code = null
) => {
  const error = new Error(message);

  error.statusCode = statusCode;

  if (code) {
    error.code = code;
  }

  return error;
};

/*
|--------------------------------------------------------------------------
| GET COMPANY MEMBERS
|--------------------------------------------------------------------------
*/

export async function getCompanyMembers(
  companyId
) {
  const result = await pool.query(
    `
    SELECT
      cm.id AS company_member_id,
      cm.id AS id,
      cm.company_id,
      cm.user_id,
      cm.role_id,
      cm.joined_at,

      u.first_name,
      u.last_name,
      u.email,
      u.phone,
      u.avatar_url,
      u.is_active,

      r.name AS role,
      r.description AS role_description,

      CASE
        WHEN u.is_active = TRUE
          THEN 'active'

        WHEN EXISTS (
          SELECT 1
          FROM company_invitations ci
          WHERE ci.company_id = cm.company_id
            AND ci.user_id = cm.user_id
            AND ci.accepted_at IS NULL
            AND ci.revoked_at IS NULL
            AND ci.expires_at > NOW()
        )
          THEN 'pending'

        ELSE 'inactive'
      END AS membership_status,

      (
        SELECT ci.expires_at
        FROM company_invitations ci
        WHERE ci.company_id = cm.company_id
          AND ci.user_id = cm.user_id
          AND ci.accepted_at IS NULL
          AND ci.revoked_at IS NULL
        ORDER BY ci.created_at DESC
        LIMIT 1
      ) AS invitation_expires_at,

      EXISTS (
        SELECT 1
        FROM company_invitations ci
        WHERE ci.company_id = cm.company_id
          AND ci.user_id = cm.user_id
          AND ci.accepted_at IS NULL
          AND ci.revoked_at IS NULL
          AND ci.expires_at > NOW()
      ) AS invitation_pending

    FROM company_members cm

    INNER JOIN users u
      ON u.id = cm.user_id

    INNER JOIN roles r
      ON r.id = cm.role_id

    WHERE cm.company_id = $1

    ORDER BY
      CASE
        WHEN u.is_active = TRUE THEN 1
        ELSE 2
      END,

      u.first_name ASC,
      u.last_name ASC
    `,
    [companyId]
  );

  return result.rows;
}

/*
|--------------------------------------------------------------------------
| CREATE COMPANY MEMBER
|--------------------------------------------------------------------------
*/

export async function createCompanyMember({
  companyId,
  firstName,
  lastName,
  email,
  phone,
  role,
}) {
  const client = await pool.connect();

  let invitationEmailData = null;

  try {
    await client.query("BEGIN");

    const normalizedEmail =
      normalizeEmail(email);

    const normalizedFirstName =
      firstName.trim();

    const normalizedLastName =
      lastName.trim();

    const normalizedPhone =
      phone?.trim() || null;

    const requestedRole =
      normalizeRole(role);

    /*
    |--------------------------------------------------------------------------
    | VERIFY COMPANY
    |--------------------------------------------------------------------------
    */

    const companyResult =
      await client.query(
        `
        SELECT
          id,
          name
        FROM companies
        WHERE id = $1
        LIMIT 1
        `,
        [companyId]
      );

    if (
      companyResult.rows.length === 0
    ) {
      throw createError(
        "Company not found.",
        404,
        "COMPANY_NOT_FOUND"
      );
    }

    const company =
      companyResult.rows[0];

    /*
    |--------------------------------------------------------------------------
    | VERIFY ROLE
    |--------------------------------------------------------------------------
    */

    let roleResult =
      await client.query(
        `
        SELECT
          id,
          name,
          description
        FROM roles
        WHERE name = $1
        LIMIT 1
        `,
        [requestedRole]
      );

    let roleRecord =
      roleResult.rows[0];

    if (
      !roleRecord &&
      requestedRole === "member"
    ) {
      roleResult =
        await client.query(
          `
          SELECT
            id,
            name,
            description
          FROM roles
          WHERE name = 'worker'
          LIMIT 1
          `
        );

      roleRecord =
        roleResult.rows[0];
    }

    if (!roleRecord) {
      throw createError(
        `Role "${requestedRole}" does not exist.`,
        400,
        "INVALID_ROLE"
      );
    }

    /*
    |--------------------------------------------------------------------------
    | FIND EXISTING USER
    |--------------------------------------------------------------------------
    */

    const existingUserResult =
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
        WHERE LOWER(email) = $1
        LIMIT 1
        `,
        [normalizedEmail]
      );

    let user;
    let isNewUser = false;

    if (
      existingUserResult.rows.length > 0
    ) {
      user =
        existingUserResult.rows[0];

      /*
      |--------------------------------------------------------------------------
      | EXISTING COMPANY MEMBERSHIP
      |--------------------------------------------------------------------------
      */

      const existingMemberResult =
        await client.query(
          `
          SELECT
            cm.id,
            cm.company_id,
            cm.user_id,
            cm.role_id
          FROM company_members cm
          WHERE cm.company_id = $1
            AND cm.user_id = $2
          LIMIT 1
          `,
          [
            companyId,
            user.id,
          ]
        );

      if (
        existingMemberResult.rows.length > 0
      ) {
        throw createError(
          "This user is already a member of this company.",
          409,
          "COMPANY_MEMBER_ALREADY_EXISTS"
        );
      }

      /*
      |--------------------------------------------------------------------------
      | INACTIVE EXISTING ACCOUNT
      |--------------------------------------------------------------------------
      */

      if (!user.is_active) {
        throw createError(
          "This user account is inactive. Reactivate the account before inviting this user again.",
          400,
          "USER_ACCOUNT_INACTIVE"
        );
      }
    } else {
      /*
      |--------------------------------------------------------------------------
      | CREATE INACTIVE ACCOUNT
      |--------------------------------------------------------------------------
      */

      const randomPassword =
        crypto.randomBytes(48).toString(
          "hex"
        );

      const passwordHash =
        await bcrypt.hash(
          randomPassword,
          12
        );

      const userResult =
        await client.query(
          `
          INSERT INTO users (
            first_name,
            last_name,
            email,
            phone,
            password_hash,
            is_active
          )
          VALUES (
            $1,
            $2,
            $3,
            $4,
            $5,
            FALSE
          )
          RETURNING
            id,
            first_name,
            last_name,
            email,
            phone,
            avatar_url,
            is_active,
            created_at
          `,
          [
            normalizedFirstName,
            normalizedLastName,
            normalizedEmail,
            normalizedPhone,
            passwordHash,
          ]
        );

      user =
        userResult.rows[0];

      isNewUser = true;
    }

    /*
    |--------------------------------------------------------------------------
    | REVOKE OLD PENDING INVITATIONS
    |--------------------------------------------------------------------------
    */

    await client.query(
      `
      UPDATE company_invitations
      SET revoked_at = NOW()
      WHERE company_id = $1
        AND user_id = $2
        AND accepted_at IS NULL
        AND revoked_at IS NULL
      `,
      [
        companyId,
        user.id,
      ]
    );

    /*
    |--------------------------------------------------------------------------
    | CREATE COMPANY MEMBERSHIP
    |--------------------------------------------------------------------------
    */

    const memberResult =
      await client.query(
        `
        INSERT INTO company_members (
          company_id,
          user_id,
          role_id
        )
        VALUES ($1, $2, $3)
        RETURNING id
        `,
        [
          companyId,
          user.id,
          roleRecord.id,
        ]
      );

    const companyMemberId =
      memberResult.rows[0].id;

    let invitationUrl = null;

    /*
    |--------------------------------------------------------------------------
    | CREATE INVITATION FOR NEW USER
    |--------------------------------------------------------------------------
    */

    if (isNewUser) {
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
          user.id,
          roleRecord.id,
          tokenHash,
          expiresAt,
        ]
      );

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

      invitationUrl =
        `${frontendUrl}/accept-invitation?token=${encodeURIComponent(
          rawToken
        )}`;

      invitationEmailData = {
        recipientEmail:
          user.email,

        recipientName:
          `${user.first_name} ${user.last_name}`.trim(),

        companyName:
          company.name,

        roleName:
          roleRecord.name,

        invitationUrl,

        expiresInDays:
          INVITATION_EXPIRY_DAYS,
      };
    }

    /*
    |--------------------------------------------------------------------------
    | LOAD CREATED MEMBER
    |--------------------------------------------------------------------------
    */

    const finalResult =
      await client.query(
        `
        SELECT
          cm.id AS company_member_id,
          cm.id AS id,
          cm.company_id,
          cm.user_id,
          cm.role_id,
          cm.joined_at,

          u.first_name,
          u.last_name,
          u.email,
          u.phone,
          u.avatar_url,
          u.is_active,

          r.name AS role,
          r.description AS role_description

        FROM company_members cm

        INNER JOIN users u
          ON u.id = cm.user_id

        INNER JOIN roles r
          ON r.id = cm.role_id

        WHERE cm.id = $1
        `,
        [companyMemberId]
      );

    if (
      finalResult.rows.length === 0
    ) {
      throw createError(
        "Company member could not be created.",
        500,
        "COMPANY_MEMBER_CREATE_FAILED"
      );
    }

    const member =
      finalResult.rows[0];

    await client.query("COMMIT");

    /*
    |--------------------------------------------------------------------------
    | SEND INVITATION AFTER COMMIT
    |--------------------------------------------------------------------------
    */

    if (invitationEmailData) {
      try {
        await sendCompanyInvitationEmail(
          invitationEmailData
        );

        member.invitationEmailSent =
          true;
      } catch (emailError) {
        console.error(
          "Company invitation email failed:",
          emailError
        );

        member.invitationEmailSent =
          false;

        member.invitationEmailError =
          "The member was created, but the invitation email could not be sent.";
      }
    } else {
      member.invitationEmailSent =
        false;

      member.invitationEmailSkippedReason =
        member.is_active
          ? "EXISTING_ACTIVE_USER"
          : "NO_INVITATION_DATA";

      console.info("[INVITATION] Email not sent", {
        reason: member.invitationEmailSkippedReason,
        recipient: member.email
          ? String(member.email).replace(
              /^(.{1,2}).*(@.*)$/,
              "$1***$2"
            )
          : "[missing]",
        companyMemberId: member.company_member_id,
      });
    }

    return member;
  } catch (error) {
    try {
      await client.query(
        "ROLLBACK"
      );
    } catch (rollbackError) {
      console.error(
        "Company member transaction rollback failed:",
        rollbackError
      );
    }

    throw error;
  } finally {
    client.release();
  }
}


/*
|--------------------------------------------------------------------------
| RESEND COMPANY INVITATION
|--------------------------------------------------------------------------
*/

export async function resendCompanyInvitation({
  companyId,
  companyMemberId,
}) {
  if (!companyId || !companyMemberId) {
    throw createError(
      "Company and member IDs are required.",
      400,
      "COMPANY_MEMBER_ID_REQUIRED"
    );
  }

  const client = await pool.connect();

  let invitationEmailData = null;

  try {
    await client.query("BEGIN");

    const memberResult = await client.query(
      `
      SELECT
        cm.id AS company_member_id,
        cm.company_id,
        cm.user_id,
        u.first_name,
        u.last_name,
        u.email,
        u.is_active,
        r.id AS role_id,
        r.name AS role_name,
        c.name AS company_name
      FROM company_members cm
      INNER JOIN users u ON u.id = cm.user_id
      INNER JOIN roles r ON r.id = cm.role_id
      INNER JOIN companies c ON c.id = cm.company_id
      WHERE cm.id = $1
        AND cm.company_id = $2
      LIMIT 1
      FOR UPDATE
      `,
      [companyMemberId, companyId]
    );

    if (memberResult.rows.length === 0) {
      throw createError(
        "Company member not found.",
        404,
        "COMPANY_MEMBER_NOT_FOUND"
      );
    }

    const member = memberResult.rows[0];

    if (member.is_active) {
      throw createError(
        "This member has already activated their account.",
        400,
        "INVITATION_NOT_NEEDED"
      );
    }

    await client.query(
      `
      UPDATE company_invitations
      SET revoked_at = NOW()
      WHERE company_id = $1
        AND user_id = $2
        AND accepted_at IS NULL
        AND revoked_at IS NULL
      `,
      [companyId, member.user_id]
    );

    const rawToken = generateInvitationToken();
    const tokenHash = hashInvitationToken(rawToken);
    const expiresAt = new Date(
      Date.now() +
        INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000
    );

    await client.query(
      `
      INSERT INTO company_invitations (
        company_id,
        user_id,
        role_id,
        token_hash,
        expires_at
      )
      VALUES ($1, $2, $3, $4, $5)
      `,
      [
        companyId,
        member.user_id,
        member.role_id,
        tokenHash,
        expiresAt,
      ]
    );

    const frontendUrl = process.env.FRONTEND_URL?.replace(/\/+$/, "");

    if (!frontendUrl) {
      throw createError(
        "FRONTEND_URL is not configured.",
        500,
        "FRONTEND_URL_NOT_CONFIGURED"
      );
    }

    invitationEmailData = {
      recipientEmail: member.email,
      recipientName: `${member.first_name} ${member.last_name}`.trim(),
      companyName: member.company_name,
      roleName: member.role_name,
      invitationUrl:
        `${frontendUrl}/accept-invitation?token=${encodeURIComponent(rawToken)}`,
      expiresInDays: INVITATION_EXPIRY_DAYS,
    };

    await client.query("COMMIT");
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch (rollbackError) {
      console.error("Invitation resend rollback failed:", rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }

  try {
    await sendCompanyInvitationEmail(invitationEmailData);
    return {
      invitationEmailSent: true,
      invitationExpiresAt: new Date(
        Date.now() + INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000
      ),
    };
  } catch (emailError) {
    console.error("Company invitation resend email failed:", emailError);
    return {
      invitationEmailSent: false,
      invitationEmailError:
        "The invitation was regenerated, but the email could not be sent.",
    };
  }
}


/*
|--------------------------------------------------------------------------
| DELETE / REMOVE COMPANY MEMBER
|--------------------------------------------------------------------------
|
| IMPORTANT:
|
| This removes the user's membership from THIS company.
|
| It does NOT delete the global users record.
|
| This protects users who may belong to another company.
|
|--------------------------------------------------------------------------
*/

export async function deleteCompanyMember({
  companyId,
  companyMemberId,
  currentUserId,
}) {
  if (
    !companyId ||
    !companyMemberId
  ) {
    throw createError(
      "Company and member IDs are required.",
      400,
      "COMPANY_MEMBER_ID_REQUIRED"
    );
  }

  if (
    currentUserId &&
    String(currentUserId) ===
      String(companyMemberId)
  ) {
    /*
    |--------------------------------------------------------------------------
    | This comparison is intentionally not relied upon for authorization.
    | The actual user ID is checked after loading the membership.
    |--------------------------------------------------------------------------
    */
  }

  const client =
    await pool.connect();

  try {
    await client.query("BEGIN");

    /*
    |--------------------------------------------------------------------------
    | LOAD MEMBERSHIP
    |--------------------------------------------------------------------------
    */

    const memberResult =
      await client.query(
        `
        SELECT
          cm.id AS company_member_id,
          cm.company_id,
          cm.user_id,
          cm.role_id,

          u.first_name,
          u.last_name,
          u.email,
          u.is_active,

          r.name AS role

        FROM company_members cm

        INNER JOIN users u
          ON u.id = cm.user_id

        INNER JOIN roles r
          ON r.id = cm.role_id

        WHERE cm.id = $1
          AND cm.company_id = $2

        FOR UPDATE
        `,
        [
          companyMemberId,
          companyId,
        ]
      );

    if (
      memberResult.rows.length === 0
    ) {
      throw createError(
        "Company member not found.",
        404,
        "COMPANY_MEMBER_NOT_FOUND"
      );
    }

    const member =
      memberResult.rows[0];

    /*
    |--------------------------------------------------------------------------
    | PREVENT SELF-REMOVAL
    |--------------------------------------------------------------------------
    */

    if (
      currentUserId &&
      String(member.user_id) ===
        String(currentUserId)
    ) {
      throw createError(
        "You cannot remove your own company membership.",
        400,
        "CANNOT_REMOVE_SELF"
      );
    }

    /*
    |--------------------------------------------------------------------------
    | REVOKE PENDING INVITATIONS
    |--------------------------------------------------------------------------
    */

    await client.query(
      `
      UPDATE company_invitations
      SET revoked_at = NOW()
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

    /*
    |--------------------------------------------------------------------------
    | REMOVE COMPANY MEMBERSHIP
    |--------------------------------------------------------------------------
    */

    await client.query(
      `
      DELETE FROM company_members
      WHERE id = $1
        AND company_id = $2
      `,
      [
        companyMemberId,
        companyId,
      ]
    );

    await client.query(
      "COMMIT"
    );

    return {
      companyMemberId:
        member.company_member_id,

      userId:
        member.user_id,

      name:
        `${member.first_name} ${member.last_name}`.trim(),

      email:
        member.email,

      role:
        member.role,
    };
  } catch (error) {
    try {
      await client.query(
        "ROLLBACK"
      );
    } catch (rollbackError) {
      console.error(
        "Company member deletion rollback failed:",
        rollbackError
      );
    }

    throw error;
  } finally {
    client.release();
  }
}