import pool from "../config/database.js";

const PLAN_LEVEL = { starter: 1, professional: 2, business: 3, enterprise: 4 };

export function requirePlan(minimumPlan = "starter") {
  return async function subscriptionGate(req, res, next) {
    try {
      const { rows } = await pool.query(
        `SELECT s.status, s.current_period_end, sp.code AS plan_code
         FROM subscriptions s
         JOIN subscription_plans sp ON sp.id = s.plan_id
         WHERE s.company_id = $1
         LIMIT 1`,
        [req.user?.companyId]
      );
      const subscription = rows[0];
      const expiredByDate = subscription?.current_period_end && new Date(subscription.current_period_end) < new Date();
      if (!subscription || subscription.status !== "active" || expiredByDate) {
        return res.status(402).json({ success: false, code: "SUBSCRIPTION_REQUIRED", message: "An active SiteVoxa subscription is required." });
      }
      if ((PLAN_LEVEL[subscription.plan_code] || 0) < (PLAN_LEVEL[minimumPlan] || 1)) {
        return res.status(403).json({ success: false, code: "PLAN_UPGRADE_REQUIRED", requiredPlan: minimumPlan, currentPlan: subscription.plan_code, message: `This feature requires the ${minimumPlan} plan or higher.` });
      }
      req.subscription = subscription;
      return next();
    } catch (error) {
      console.error("Subscription gate error:", error);
      return res.status(500).json({ success: false, message: "Unable to validate subscription." });
    }
  };
}


// Non-destructive entitlement resolver for demo-friendly routes.
// Demo accounts have no active paid entitlement. They can use routes that
// explicitly allow demo access; paid-only routes must call requirePlan().
export async function resolveCompanyEntitlement(req, res, next) {
  try {
    if (!req.user?.companyId) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }
    const { rows } = await pool.query(
      `SELECT s.status, s.current_period_end, s.cancel_at_period_end,
              sp.code AS plan_code
       FROM subscriptions s
       JOIN subscription_plans sp ON sp.id = s.plan_id
       WHERE s.company_id = $1 LIMIT 1`,
      [req.user.companyId]
    );
    const subscription = rows[0] || null;
    const paid = Boolean(subscription && subscription.status === "active" &&
      subscription.current_period_end &&
      new Date(subscription.current_period_end).getTime() > Date.now());
    req.entitlement = paid
      ? { kind: "paid", plan: subscription.plan_code, expiresAt: subscription.current_period_end }
      : { kind: "demo", plan: "demo", expiresAt: null };
    return next();
  } catch (error) {
    console.error("Resolve entitlement error:", error);
    return res.status(500).json({ success: false, message: "Unable to validate access." });
  }
}
