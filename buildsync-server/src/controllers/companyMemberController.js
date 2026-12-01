import {
  getCompanyMembers,
  createCompanyMember,
  resendCompanyInvitation,
  deleteCompanyMember,
} from "../services/companyMemberService.js";

/*
|--------------------------------------------------------------------------
| ALLOWED COMPANY ROLES
|--------------------------------------------------------------------------
*/

const ALLOWED_ROLES = [
  "owner",
  "admin",
  "project_manager",
  "site_engineer",
  "worker",
  "client",
];

/*
|--------------------------------------------------------------------------
| HELPERS
|--------------------------------------------------------------------------
*/

const normalizeRole = (role) =>
  role?.trim().toLowerCase() || "worker";

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    email
  );

/*
|--------------------------------------------------------------------------
| LIST COMPANY MEMBERS
|--------------------------------------------------------------------------
*/

export async function list(
  req,
  res
) {
  try {
    const members =
      await getCompanyMembers(
        req.user.companyId
      );

    return res.status(200).json({
      success: true,
      data: members,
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
      code:
        "COMPANY_MEMBERS_LOAD_FAILED",
    });
  }
}

/*
|--------------------------------------------------------------------------
| CREATE / INVITE COMPANY MEMBER
|--------------------------------------------------------------------------
*/

export async function create(
  req,
  res
) {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      role,
    } = req.body;

    /*
    |--------------------------------------------------------------------------
    | FIRST NAME
    |--------------------------------------------------------------------------
    */

    if (
      typeof firstName !== "string" ||
      !firstName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "First name is required.",
        code:
          "FIRST_NAME_REQUIRED",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | LAST NAME
    |--------------------------------------------------------------------------
    */

    if (
      typeof lastName !== "string" ||
      !lastName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Last name is required.",
        code:
          "LAST_NAME_REQUIRED",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | EMAIL
    |--------------------------------------------------------------------------
    */

    if (
      typeof email !== "string" ||
      !email.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Email is required.",
        code:
          "EMAIL_REQUIRED",
      });
    }

    const normalizedEmail =
      email.trim().toLowerCase();

    if (
      !isValidEmail(
        normalizedEmail
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide a valid email address.",
        code:
          "INVALID_EMAIL",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | ROLE
    |--------------------------------------------------------------------------
    */

    const normalizedRole =
      normalizeRole(role);

    const companyRole =
      normalizedRole === "member"
        ? "worker"
        : normalizedRole;

    if (
      !ALLOWED_ROLES.includes(
        companyRole
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid company member role.",
        code:
          "INVALID_COMPANY_MEMBER_ROLE",
        allowedRoles:
          ALLOWED_ROLES,
      });
    }

    /*
    |--------------------------------------------------------------------------
    | PHONE
    |--------------------------------------------------------------------------
    */

    const normalizedPhone =
      typeof phone === "string" &&
      phone.trim()
        ? phone.trim()
        : null;

    /*
    |--------------------------------------------------------------------------
    | CREATE MEMBER
    |--------------------------------------------------------------------------
    */

    const member =
      await createCompanyMember({
        companyId:
          req.user.companyId,

        firstName:
          firstName.trim(),

        lastName:
          lastName.trim(),

        email:
          normalizedEmail,

        phone:
          normalizedPhone,

        role:
          companyRole,
      });

    /*
    |--------------------------------------------------------------------------
    | INVITATION STATUS
    |--------------------------------------------------------------------------
    */

    const invitationEmailSent =
      member.invitationEmailSent ===
      true;

    let message;

    if (
      invitationEmailSent
    ) {
      message =
        "Company member invited successfully. An invitation email has been sent.";
    } else if (
      member.is_active
    ) {
      message =
        "Company member added successfully.";
    } else {
      message =
        "Company member created, but the invitation email could not be sent.";
    }

    /*
    |--------------------------------------------------------------------------
    | REMOVE INTERNAL EMAIL ERROR
    |--------------------------------------------------------------------------
    */

    const {
      invitationEmailError,
      ...safeMember
    } = member;

    return res.status(201).json({
      success: true,
      message,
      data: {
        ...safeMember,
        invitationEmailSent,
      },
    });
  } catch (error) {
    console.error(
      "Create company member error:",
      error
    );

    if (
      error.statusCode
    ) {
      return res.status(
        error.statusCode
      ).json({
        success: false,
        message:
          error.message,
        code:
          error.code,
      });
    }

    if (
      error.code === "23505"
    ) {
      return res.status(409).json({
        success: false,
        message:
          "This user already belongs to this company.",
        code:
          "COMPANY_MEMBER_ALREADY_EXISTS",
      });
    }

    return res.status(500).json({
      success: false,
      message:
        "Unable to create company member.",
      code:
        "COMPANY_MEMBER_CREATE_FAILED",
    });
  }
}


/*
|--------------------------------------------------------------------------
| RESEND COMPANY INVITATION
|--------------------------------------------------------------------------
*/

export async function resendInvitation(req, res) {
  try {
    const { memberId } = req.params;

    if (!memberId?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Company member ID is required.",
        code: "COMPANY_MEMBER_ID_REQUIRED",
      });
    }

    const result = await resendCompanyInvitation({
      companyId: req.user.companyId,
      companyMemberId: memberId.trim(),
    });

    return res.status(200).json({
      success: true,
      message: result.invitationEmailSent
        ? "Invitation email sent successfully."
        : "Invitation was regenerated, but the email could not be sent.",
      data: result,
    });
  } catch (error) {
    console.error("Resend company invitation error:", error);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
        code: error.code,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to resend company invitation.",
      code: "COMPANY_INVITATION_RESEND_FAILED",
    });
  }
}


/*
|--------------------------------------------------------------------------
| DELETE / REMOVE COMPANY MEMBER
|--------------------------------------------------------------------------
*/

export async function remove(
  req,
  res
) {
  try {
    const {
      memberId,
    } = req.params;

    if (
      typeof memberId !== "string" ||
      !memberId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Company member ID is required.",
        code:
          "COMPANY_MEMBER_ID_REQUIRED",
      });
    }

    const result =
      await deleteCompanyMember({
        companyId:
          req.user.companyId,

        companyMemberId:
          memberId.trim(),

        currentUserId:
          req.user.id,
      });

    return res.status(200).json({
      success: true,
      message:
        "Company member removed successfully.",
      data: result,
    });
  } catch (error) {
    console.error(
      "Remove company member error:",
      error
    );

    if (
      error.statusCode
    ) {
      return res.status(
        error.statusCode
      ).json({
        success: false,
        message:
          error.message,
        code:
          error.code,
      });
    }

    return res.status(500).json({
      success: false,
      message:
        "Unable to remove company member.",
      code:
        "COMPANY_MEMBER_DELETE_FAILED",
    });
  }
}