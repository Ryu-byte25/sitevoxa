import pool from "../src/config/database.js";
import { fetchVerifiedGumroadSale } from "../src/services/gumroadService.js";
import { decideGumroadLifecycle } from "../src/services/gumroadLifecycleService.js";

// Read-only operator reconciliation. Never mutates a paid subscription.
// Run with: node scripts/auditGumroadSubscriptions.js
try {
  const { rows } = await pool.query(
    `SELECT s.company_id, s.provider_subscription_code, s.current_period_end,
            pt.provider_reference AS last_sale_id
     FROM subscriptions s
     LEFT JOIN LATERAL (
       SELECT provider_reference FROM payment_transactions
       WHERE subscription_id = s.id AND provider = 'gumroad'
       ORDER BY paid_at DESC NULLS LAST LIMIT 1
     ) pt ON TRUE
     WHERE s.provider = 'gumroad'`
  );
  for (const sub of rows) {
    try {
      if (!sub.last_sale_id) {
        console.log(JSON.stringify({ companyId: sub.company_id, action: "manual_review", reason: "NO_VERIFIED_SALE" }));
        continue;
      }
      const sale = await fetchVerifiedGumroadSale(sub.last_sale_id);
      const decision = decideGumroadLifecycle({ subscription: sub, verifiedSale: sale });
      console.log(JSON.stringify({ companyId: sub.company_id, ...decision }));
    } catch (error) {
      console.error(JSON.stringify({ companyId: sub.company_id, action: "manual_review", reason: "VERIFICATION_ERROR" }));
      process.exitCode = 1;
    }
  }
} catch (error) {
  console.error("Reconciliation audit failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
