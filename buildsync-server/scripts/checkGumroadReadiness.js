import pool from "../src/config/database.js";

// Read-only launch gate: exits nonzero on missing tables/columns or
// subscriptions whose paid-through dates are invalid. Does not grant access.
const failures = [];
try {
  const tables = ["subscription_plans", "subscriptions", "payment_transactions", "payment_webhook_events", "gumroad_purchase_claims"];
  for (const name of tables) {
    const { rows } = await pool.query("SELECT to_regclass($1) AS table_name", ["public." + name]);
    if (!rows[0]?.table_name) failures.push("Missing database table: " + name);
  }
  if (!failures.length) {
    const { rows: plans } = await pool.query("SELECT code FROM subscription_plans WHERE code='enterprise' AND is_active=TRUE");
    if (!plans.length) failures.push("Enterprise plan missing or inactive");
    const { rows: bad } = await pool.query(
      `SELECT company_id FROM subscriptions
       WHERE provider='gumroad' AND status='active'
       AND (current_period_end IS NULL OR current_period_end <= NOW()) LIMIT 10`
    );
    if (bad.length) failures.push("Active Gumroad subscriptions have expired/missing paid-through dates: " + bad.length);
    const { rows: duplicates } = await pool.query(
      `SELECT provider_subscription_code FROM subscriptions
       WHERE provider='gumroad' AND provider_subscription_code IS NOT NULL
       GROUP BY provider_subscription_code HAVING COUNT(*) > 1 LIMIT 1`
    );
    if (duplicates.length) failures.push("Duplicate Gumroad subscription identifiers");
  }
} catch (error) {
  failures.push("Database preflight failed: " + error.message);
} finally {
  await pool.end();
}
if (failures.length) {
  for (const message of failures) console.error("FAIL:", message);
  process.exitCode = 1;
} else {
  console.log("Database preflight checks passed. This does NOT validate Gumroad checkout, payouts, webhook events, or lifecycle automation.");
}
