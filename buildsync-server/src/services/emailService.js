import { BrevoClient } from "@getbrevo/brevo";

const apiKey = process.env.BREVO_API_KEY;
const senderEmail = process.env.BREVO_SENDER_EMAIL;
const senderName = process.env.BREVO_SENDER_NAME || "SiteVoxa";

if (!apiKey) {
  throw new Error("BREVO_API_KEY is not configured.");
}

if (!senderEmail) {
  throw new Error("BREVO_SENDER_EMAIL is not configured.");
}

const brevo = new BrevoClient({
  apiKey,
  timeoutInSeconds: 30,
  maxRetries: 3,
});

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

export const sendCompanyInvitationEmail = async ({
  recipientEmail,
  recipientName,
  companyName,
  roleName,
  invitationUrl,
  expiresInDays = 7,
}) => {
  if (!recipientEmail) {
    throw new Error("Recipient email is required.");
  }

  if (!invitationUrl) {
    throw new Error("Invitation URL is required.");
  }

  const safeRecipientName = escapeHtml(recipientName || "there");
  const safeCompanyName = escapeHtml(companyName || "your company");
  const safeRoleName = escapeHtml(roleName || "Member");

  const subject = `You're invited to join ${companyName} on SiteVoxa`;

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta
    name="viewport"
    content="width=device-width, initial-scale=1.0"
  />
  <title>SiteVoxa Invitation</title>
</head>

<body
  style="
    margin: 0;
    padding: 0;
    background-color: #f5f7fb;
    font-family: Arial, Helvetica, sans-serif;
    color: #1f2937;
  "
>
  <div style="padding: 40px 16px;">
    <div
      style="
        max-width: 600px;
        margin: 0 auto;
        background: #ffffff;
        border-radius: 12px;
        overflow: hidden;
        border: 1px solid #e5e7eb;
      "
    >
      <div
        style="
          padding: 28px 32px;
          background: #111827;
          color: #ffffff;
        "
      >
        <h1
          style="
            margin: 0;
            font-size: 24px;
            line-height: 1.3;
          "
        >
          SiteVoxa
        </h1>
      </div>

      <div style="padding: 32px;">
        <h2
          style="
            margin: 0 0 16px;
            font-size: 22px;
            line-height: 1.4;
            color: #111827;
          "
        >
          You're invited to join SiteVoxa
        </h2>

        <p
          style="
            margin: 0 0 16px;
            font-size: 16px;
            line-height: 1.7;
          "
        >
          Hi ${safeRecipientName},
        </p>

        <p
          style="
            margin: 0 0 16px;
            font-size: 16px;
            line-height: 1.7;
          "
        >
          You've been invited to join
          <strong>${safeCompanyName}</strong>
          on SiteVoxa as a
          <strong>${safeRoleName}</strong>.
        </p>

        <p
          style="
            margin: 0 0 28px;
            font-size: 16px;
            line-height: 1.7;
          "
        >
          Click the button below to accept the invitation and create
          your password.
        </p>

        <div style="text-align: center; margin-bottom: 28px;">
          <a
            href="${invitationUrl}"
            style="
              display: inline-block;
              padding: 14px 24px;
              background: #111827;
              color: #ffffff;
              text-decoration: none;
              border-radius: 8px;
              font-size: 16px;
              font-weight: 600;
            "
          >
            Accept Invitation
          </a>
        </div>

        <p
          style="
            margin: 0 0 12px;
            font-size: 14px;
            line-height: 1.6;
            color: #6b7280;
          "
        >
          This invitation expires in ${expiresInDays} days.
        </p>

        <p
          style="
            margin: 0;
            font-size: 14px;
            line-height: 1.6;
            color: #6b7280;
          "
        >
          If you weren't expecting this invitation, you can safely ignore
          this email.
        </p>
      </div>

      <div
        style="
          padding: 20px 32px;
          border-top: 1px solid #e5e7eb;
          color: #9ca3af;
          font-size: 12px;
          line-height: 1.5;
        "
      >
        This is an automated email from SiteVoxa. Please do not reply
        directly to this message.
      </div>
    </div>
  </div>
</body>
</html>
`;

  const textContent = `
You're invited to join SiteVoxa

Hi ${recipientName || "there"},

You've been invited to join ${companyName || "your company"} on SiteVoxa as a ${roleName || "Member"}.

Accept your invitation here:

${invitationUrl}

This invitation expires in ${expiresInDays} days.

If you weren't expecting this invitation, you can safely ignore this email.
`;

  const result = await brevo.transactionalEmails.sendTransacEmail({
    subject,
    htmlContent,
    textContent,
    sender: {
      name: senderName,
      email: senderEmail,
    },
    to: [
      {
        email: recipientEmail,
        name: recipientName || undefined,
      },
    ],
  });

  return result;
};