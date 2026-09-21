import {
  validateInvitation,
  acceptInvitation,
  resendCompanyInvitation,
} from "../services/invitationService.js";

/* =========================================================
   VALIDATE INVITATION
========================================================= */

export async function validate(
  req,
  res
) {
  try {
    const {
      token,
    } = req.body;

    const invitation =
      await validateInvitation(
        token
      );

    return res.status(200).json({
      success: true,

      message:
        "Invitation is valid.",

      data: {
        invitation,
      },
    });
  } catch (error) {
    console.error(
      "Validate invitation error:",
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
        "Unable to validate invitation.",

      code:
        "INVITATION_VALIDATION_FAILED",
    });
  }
}

/* =========================================================
   ACCEPT INVITATION
========================================================= */

export async function accept(
  req,
  res
) {
  try {
    const {
      token,
      password,
      confirmPassword,
    } = req.body;

    const result =
      await acceptInvitation({
        token,
        password,
        confirmPassword,
      });

    return res.status(200).json({
      success: true,

      message:
        "Invitation accepted successfully. Your account is now active.",

      data:
        result,
    });
  } catch (error) {
    console.error(
      "Accept invitation error:",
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
        "Unable to accept invitation.",

      code:
        "INVITATION_ACCEPTANCE_FAILED",
    });
  }
}

/* =========================================================
   RESEND INVITATION
========================================================= */

export async function resend(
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
      await resendCompanyInvitation({
        companyId:
          req.user.companyId,

        companyMemberId:
          memberId.trim(),
      });

    return res.status(200).json({
      success: true,

      message:
        "Invitation email sent successfully.",

      data:
        result,
    });
  } catch (error) {
    console.error(
      "Resend invitation error:",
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
        "Unable to resend invitation.",

      code:
        "INVITATION_RESEND_FAILED",
    });
  }
}