import pool from "../config/database.js";
import {
  sendDemoLeadNotification,
  sendDemoRequestConfirmation,
} from "../services/emailService.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_PLANS = new Set(["starter", "professional", "business", "enterprise"]);

const clean = (value, max) =>
  typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";

export async function createDemoLead(req, res) {
  try {
    const name = clean(req.body?.name, 160);
    const email = clean(req.body?.email, 255).toLowerCase();
    const company = clean(req.body?.company, 255);
    const message = clean(req.body?.message, 3000);
    const rawPlan = clean(req.body?.interestedPlan, 40).toLowerCase();
    const interestedPlan = ALLOWED_PLANS.has(rawPlan) ? rawPlan : null;

    if (!name || !email || !company) {
      return res.status(400).json({ success: false, message: "Name, work email and company are required." });
    }

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ success: false, message: "Enter a valid work email address." });
    }

    const { rows } = await pool.query(
      `INSERT INTO demo_leads (name, email, company, message, interested_plan)
       VALUES ($1, $2, $3, NULLIF($4, ''), $5)
       RETURNING id, status, created_at`,
      [name, email, company, message, interestedPlan]
    );

    const lead = rows[0];

    // The lead is already safely stored before email delivery is attempted.
    // Email-provider failures must never turn a captured lead into a failed form submission.
    const emailResults = await Promise.allSettled([
      sendDemoLeadNotification({
        id: lead.id,
        name,
        email,
        company,
        message,
        interestedPlan,
        createdAt: lead.created_at,
      }),
      sendDemoRequestConfirmation({ name, email, company }),
    ]);

    emailResults.forEach((result, index) => {
      if (result.status === "rejected") {
        const emailType = index === 0 ? "sales notification" : "prospect confirmation";
        console.error(`Demo lead ${emailType} failed for ${lead.id}:`, result.reason);
      }
    });

    return res.status(201).json({
      success: true,
      message: "Demo request received. We'll be in touch shortly.",
      lead,
    });
  } catch (error) {
    console.error("Create demo lead error:", error);
    return res.status(500).json({ success: false, message: "Unable to submit your demo request right now." });
  }
}