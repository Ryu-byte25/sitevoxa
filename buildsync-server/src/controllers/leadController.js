import pool from "../config/database.js";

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

    return res.status(201).json({
      success: true,
      message: "Demo request received. We'll be in touch shortly.",
      lead: rows[0],
    });
  } catch (error) {
    console.error("Create demo lead error:", error);
    return res.status(500).json({ success: false, message: "Unable to submit your demo request right now." });
  }
}