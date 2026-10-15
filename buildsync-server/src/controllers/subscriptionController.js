import pool from "../config/database.js";

export async function getCurrentSubscription(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT s.id, s.status, s.market, s.billing_cycle, s.currency, s.provider,
              s.current_period_start, s.current_period_end, s.cancel_at_period_end,
              s.cancelled_at, s.payment_failed_at, s.provider_status, s.provider_access_ends_at,
              s.provider_verified_at, sp.code AS plan_code, sp.name AS plan_name
       FROM subscriptions s
       JOIN subscription_plans sp ON sp.id = s.plan_id
       WHERE s.company_id = $1
       LIMIT 1`,
      [req.user.companyId]
    );
    return res.json({ success: true, subscription: rows[0] || null });
  } catch (error) {
    console.error("Get subscription error:", error);
    return res.status(500).json({ success: false, message: "Unable to load subscription." });
  }
}

export async function getPaymentHistory(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT pt.id, pt.provider_reference AS reference, pt.provider, pt.market,
              pt.billing_cycle, pt.currency, pt.amount_minor, pt.status, pt.paid_at,
              pt.created_at, sp.code AS plan_code, sp.name AS plan_name
       FROM payment_transactions pt
       JOIN subscription_plans sp ON sp.id = pt.plan_id
       WHERE pt.company_id = $1
       ORDER BY pt.created_at DESC
       LIMIT 50`,
      [req.user.companyId]
    );
    return res.json({ success: true, payments: rows });
  } catch (error) {
    console.error("Get payment history error:", error);
    return res.status(500).json({ success: false, message: "Unable to load payment history." });
  }
}

