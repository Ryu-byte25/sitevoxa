import { BrevoClient } from "@getbrevo/brevo";

const apiKey = process.env.BREVO_API_KEY;
const senderEmail = process.env.BREVO_SENDER_EMAIL;
const senderName = process.env.BREVO_SENDER_NAME || "SiteVoxa";

if (!apiKey) throw new Error("BREVO_API_KEY is not configured.");
if (!senderEmail) throw new Error("BREVO_SENDER_EMAIL is not configured.");

const brevo = new BrevoClient({ apiKey, timeoutInSeconds: 30, maxRetries: 3 });

const escapeHtml = (value = "") => String(value)
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#039;");

const sendEmail = ({ to, toName, subject, htmlContent, textContent, replyTo }) =>
  brevo.transactionalEmails.sendTransacEmail({
    subject,
    htmlContent,
    textContent,
    sender: { name: senderName, email: senderEmail },
    to: [{ email: to, name: toName || undefined }],
    ...(replyTo ? { replyTo } : {}),
  });

export const sendCompanyInvitationEmail = async ({ recipientEmail, recipientName, companyName, roleName, invitationUrl, expiresInDays = 7 }) => {
  if (!recipientEmail) throw new Error("Recipient email is required.");
  if (!invitationUrl) throw new Error("Invitation URL is required.");

  const safeRecipientName = escapeHtml(recipientName || "there");
  const safeCompanyName = escapeHtml(companyName || "your company");
  const safeRoleName = escapeHtml(roleName || "Member");
  const safeUrl = escapeHtml(invitationUrl);
  const subject = `You're invited to join ${companyName} on SiteVoxa`;
  const htmlContent = `<!doctype html><html><body style="margin:0;background:#f5f7fb;font-family:Arial,sans-serif;color:#1f2937"><div style="padding:40px 16px"><div style="max-width:600px;margin:auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden"><div style="padding:28px 32px;background:#111827;color:#fff"><h1 style="margin:0;font-size:24px">SiteVoxa</h1></div><div style="padding:32px"><h2>You're invited to join SiteVoxa</h2><p>Hi ${safeRecipientName},</p><p>You've been invited to join <strong>${safeCompanyName}</strong> on SiteVoxa as a <strong>${safeRoleName}</strong>.</p><p style="margin:28px 0"><a href="${safeUrl}" style="display:inline-block;padding:14px 24px;background:#111827;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">Accept Invitation</a></p><p style="color:#6b7280">This invitation expires in ${expiresInDays} days.</p></div></div></div></body></html>`;
  const textContent = `You're invited to join SiteVoxa\n\nHi ${recipientName || "there"},\n\nYou've been invited to join ${companyName || "your company"} on SiteVoxa as a ${roleName || "Member"}.\n\nAccept your invitation here:\n${invitationUrl}\n\nThis invitation expires in ${expiresInDays} days.`;
  return sendEmail({ to: recipientEmail, toName: recipientName, subject, htmlContent, textContent });
};

export const sendPasswordResetEmail = async ({ recipientEmail, recipientName, resetUrl, expiresInMinutes = 30 }) => {
  if (!recipientEmail) throw new Error("Recipient email is required.");
  if (!resetUrl) throw new Error("Password reset URL is required.");
  const safeName = escapeHtml(recipientName || "there");
  const safeUrl = escapeHtml(resetUrl);
  const subject = "Reset your SiteVoxa password";
  const htmlContent = `<!doctype html><html><body style="margin:0;background:#f4f7f5;font-family:Arial,sans-serif;color:#17352a"><div style="padding:36px 16px"><div style="max-width:600px;margin:auto;background:#fff;border:1px solid #dce7df;border-radius:16px;overflow:hidden"><div style="padding:26px 30px;background:#0b3b2d;color:#fff"><h1 style="margin:0;font-size:24px">SiteVoxa</h1></div><div style="padding:30px"><h2 style="margin-top:0">Reset your password</h2><p>Hi ${safeName},</p><p>We received a request to reset the password for your SiteVoxa account.</p><p style="margin:28px 0"><a href="${safeUrl}" style="display:inline-block;padding:14px 24px;background:#0b3b2d;color:#fff;text-decoration:none;border-radius:8px;font-weight:700">Choose a new password</a></p><p style="color:#718178">This link expires in ${expiresInMinutes} minutes and can only be used once. If you did not request this reset, you can ignore this email.</p></div></div></div></body></html>`;
  const textContent = `Reset your SiteVoxa password\n\nHi ${recipientName || "there"},\n\nUse this link to choose a new password:\n${resetUrl}\n\nThis link expires in ${expiresInMinutes} minutes and can only be used once.`;
  return sendEmail({ to: recipientEmail, toName: recipientName, subject, htmlContent, textContent });
};

export const sendDemoLeadNotification = async ({ id, name, email, company, message, interestedPlan, createdAt }) => {
  const salesEmail = process.env.SITEVOXA_SALES_EMAIL;
  if (!salesEmail) throw new Error("SITEVOXA_SALES_EMAIL is not configured.");

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeCompany = escapeHtml(company);
  const safeMessage = escapeHtml(message || "Not provided");
  const safePlan = escapeHtml(interestedPlan || "Not specified");
  const safeId = escapeHtml(id);
  const safeDate = escapeHtml(createdAt ? new Date(createdAt).toLocaleString("en-GB", { timeZone: "UTC" }) + " UTC" : "");
  const subject = `New SiteVoxa demo request — ${company}`;
  const htmlContent = `<!doctype html><html><body style="margin:0;background:#f4f7f5;font-family:Arial,sans-serif;color:#17352a"><div style="padding:36px 16px"><div style="max-width:620px;margin:auto;background:#fff;border:1px solid #dce7df;border-radius:16px;overflow:hidden"><div style="padding:26px 30px;background:#0b3b2d;color:#fff"><div style="font-size:13px;color:#b8f35d;font-weight:700">SITEVOXA SALES</div><h1 style="margin:8px 0 0;font-size:24px">New demo request</h1></div><div style="padding:30px"><p><strong>Company:</strong> ${safeCompany}</p><p><strong>Contact:</strong> ${safeName}</p><p><strong>Email:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a></p><p><strong>Interested plan:</strong> ${safePlan}</p><p><strong>Message:</strong><br>${safeMessage}</p><hr style="border:0;border-top:1px solid #e6ece8;margin:24px 0"><p style="font-size:12px;color:#718178">Lead ID: ${safeId}<br>Received: ${safeDate}</p></div></div></div></body></html>`;
  const textContent = `New SiteVoxa demo request\n\nCompany: ${company}\nContact: ${name}\nEmail: ${email}\nInterested plan: ${interestedPlan || "Not specified"}\nMessage: ${message || "Not provided"}\n\nLead ID: ${id}\nReceived: ${createdAt || ""}`;
  return sendEmail({ to: salesEmail, toName: "SiteVoxa Sales", subject, htmlContent, textContent, replyTo: { email, name } });
};

export const sendDemoRequestConfirmation = async ({ name, email, company }) => {
  const safeName = escapeHtml(name || "there");
  const safeCompany = escapeHtml(company || "your company");
  const subject = "We've received your SiteVoxa demo request";
  const htmlContent = `<!doctype html><html><body style="margin:0;background:#f4f7f5;font-family:Arial,sans-serif;color:#17352a"><div style="padding:36px 16px"><div style="max-width:620px;margin:auto;background:#fff;border:1px solid #dce7df;border-radius:16px;overflow:hidden"><div style="padding:26px 30px;background:#0b3b2d;color:#fff"><h1 style="margin:0;font-size:24px">SiteVoxa</h1></div><div style="padding:30px"><h2 style="margin-top:0">Demo request received.</h2><p>Hi ${safeName},</p><p>Thanks for your interest in SiteVoxa. We've received the demo request for <strong>${safeCompany}</strong>.</p><p>We'll follow up to learn a little about your projects and prepare a walkthrough around the way your team works.</p><p style="margin-top:28px">SiteVoxa<br><span style="color:#718178">Construction operations, connected.</span></p></div></div></div></body></html>`;
  const textContent = `Demo request received\n\nHi ${name || "there"},\n\nThanks for your interest in SiteVoxa. We've received the demo request for ${company || "your company"}.\n\nWe'll follow up to learn about your projects and prepare a walkthrough around the way your team works.\n\nSiteVoxa\nConstruction operations, connected.`;
  return sendEmail({ to: email, toName: name, subject, htmlContent, textContent });
};

export const sendGumroadActivationEmail = async ({ recipientEmail, activationUrl, expiresInHours = 72 }) => {
  if (!recipientEmail) throw new Error("Recipient email is required.");
  if (!activationUrl) throw new Error("Activation URL is required.");
  const safeUrl = escapeHtml(activationUrl);
  const subject = "Your SiteVoxa ERP is ready";
  const htmlContent = `<!doctype html><html><body style="margin:0;background:#f4f7f5;font-family:Arial,sans-serif;color:#17352a">
    <div style="padding:36px 16px"><div style="max-width:620px;margin:auto;background:#fff;border:1px solid #dce7df;border-radius:16px;overflow:hidden">
      <div style="padding:26px 30px;background:#0b3b2d;color:#fff"><h1 style="margin:0">SiteVoxa</h1></div>
      <div style="padding:30px"><h2 style="margin-top:0">Your ERP workspace is ready.</h2>
      <p>Your SiteVoxa payment has been verified and your private ERP workspace has been created.</p>
      <p style="margin:28px 0"><a href="${safeUrl}" style="display:inline-block;padding:14px 24px;background:#0b3b2d;color:#fff;text-decoration:none;border-radius:8px;font-weight:700">Create your account</a></p>
      <p style="color:#718178">This activation link expires in ${expiresInHours} hours and can only be used once.</p>
      </div></div></div></body></html>`;
  const textContent = `Your SiteVoxa ERP is ready.

Your payment has been verified and your private ERP workspace has been created.

Create your account:
${activationUrl}

This activation link expires in ${expiresInHours} hours and can only be used once.`;
  return sendEmail({ to: recipientEmail, subject, htmlContent, textContent });
};


export const sendPaystackActivationEmail = async ({ recipientEmail, activationUrl, expiresInHours = 72 }) => {
  if (!recipientEmail) throw new Error("Recipient email is required.");
  if (!activationUrl) throw new Error("Activation URL is required.");
  const safeUrl = escapeHtml(activationUrl);
  const subject = "Your SiteVoxa ERP is ready";
  const htmlContent = `<!doctype html><html><body style="margin:0;background:#f4f7f5;font-family:Arial,sans-serif;color:#17352a"><div style="padding:36px 16px"><div style="max-width:620px;margin:auto;background:#fff;border:1px solid #dce7df;border-radius:16px;overflow:hidden"><div style="padding:26px 30px;background:#0b3b2d;color:#fff"><h1 style="margin:0">SiteVoxa</h1></div><div style="padding:30px"><h2 style="margin-top:0">Your ERP workspace is ready.</h2><p>Your Paystack payment has been verified and your private ERP workspace has been created.</p><p style="margin:28px 0"><a href="${safeUrl}" style="display:inline-block;padding:14px 24px;background:#0b3b2d;color:#fff;text-decoration:none;border-radius:8px;font-weight:700">Create your account</a></p><p style="color:#718178">This activation link expires in ${expiresInHours} hours and can only be used once.</p></div></div></div></body></html>`;
  const textContent = `Your SiteVoxa ERP is ready.\n\nYour Paystack payment has been verified and your private ERP workspace has been created.\n\nCreate your account:\n${activationUrl}\n\nThis activation link expires in ${expiresInHours} hours and can only be used once.`;
  return sendEmail({ to: recipientEmail, subject, htmlContent, textContent });
};