import { fetchVerifiedGumroadSubscriber } from "../src/services/gumroadSubscriberService.js";
import { billingSnapshot } from "../src/services/gumroadBilling.js";
import { billingCycle } from "../src/services/gumroadSyncService.js";
import pool from "../src/config/database.js";
import { fetchVerifiedGumroadSale, validateEnterpriseGumroadSale } from "../src/services/gumroadService.js";

// Operator-only CLI. Never expose this as a public HTTP route.
// Usage: node scripts/approveGumroadClaim.js <sale_id>
// Requires a verified sale and an existing owner-linked claim.
// This deliberately does not send an invitation: the claimant already has
// an authenticated owner account, so resetting their password is unsafe.
const saleId = process.argv[2];
if (!saleId) {
  console.error("Usage: node scripts/approveGumroadClaim.js <sale_id>");
  process.exit(2);
}
let client;
try {
  const sale = await fetchVerifiedGumroadSale(saleId);
  validateEnterpriseGumroadSale(sale);
  if (!sale.subscriptionId) throw new Error("GUMROAD_MEMBERSHIP_REQUIRED");

  const subscriber = await fetchVerifiedGumroadSubscriber(sale.subscriptionId);
  if (!Array.isArray(subscriber.purchase_ids) || subscriber.purchase_ids.length > 1000) throw new Error("GUMROAD_PURCHASE_LIMIT");
  const sales = [];
  for (const id of subscriber.purchase_ids) sales.push(await fetchVerifiedGumroadSale(id));
  const state = billingSnapshot(subscriber,sales,{productId:process.env.GUMROAD_ENTERPRISE_PRODUCT_ID});
  const paidAt = state.periodStart;
  const periodEnd = state.periodEnd;
  if (!periodEnd || periodEnd <= new Date() || (state.accessEndsAt && state.accessEndsAt <= new Date())) throw new Error("GUMROAD_PURCHASE_EXPIRED");

  client = await pool.connect();
  await client.query("BEGIN");
  const result = await client.query(
    `SELECT g.*, u.email AS owner_email, cm.role_id, r.name AS role_name
     FROM gumroad_purchase_claims g
     JOIN users u ON u.id = g.claimed_by
     JOIN company_members cm ON cm.company_id = g.company_id AND cm.user_id = g.claimed_by
     JOIN roles r ON r.id = cm.role_id
     WHERE g.sale_id = $1 FOR UPDATE OF g`, [sale.id]
  );
  const claim = result.rows[0];
  if (!claim) throw new Error("CLAIM_NOT_FOUND");
  if (claim.status !== "pending_review") throw new Error("CLAIM_NOT_PENDING");
  if (claim.role_name.toLowerCase() !== "owner" || claim.owner_email.toLowerCase() !== sale.email ||
      claim.buyer_email !== sale.email || claim.subscription_id !== sale.subscriptionId ||
      claim.product_id !== sale.productId || Number(claim.amount_minor) !== sale.price ||
      claim.currency.toLowerCase() !== sale.currency) {
    throw new Error("CLAIM_OWNER_OR_PURCHASE_MISMATCH");
  }

  const plan = await client.query("SELECT id FROM subscription_plans WHERE code = 'enterprise' AND is_active = TRUE");
  if (!plan.rows[0]) throw new Error("ENTERPRISE_PLAN_MIGRATION_REQUIRED");
  const existing = await client.query("SELECT id, provider, status FROM subscriptions WHERE company_id = $1 FOR UPDATE", [claim.company_id]);
  if (existing.rows.length) throw new Error("EXISTING_SUBSCRIPTION_REQUIRES_MANUAL_RECONCILIATION");

  const subscription = await client.query(
    `INSERT INTO subscriptions (company_id, plan_id, market, billing_cycle, currency, status, provider,
      provider_subscription_code, current_period_start, current_period_end,
      cancel_at_period_end,cancelled_at,payment_failed_at,provider_status,provider_access_ends_at,provider_verified_at)
     VALUES ($1,$2,'international',$6,'USD',$7,'gumroad',$3,$4,$5,$8,$9,$10,$11,$12,NOW())
     RETURNING id`,
    [claim.company_id, plan.rows[0].id, sale.subscriptionId, paidAt, periodEnd, billingCycle(state.latest.recurrence), state.status,state.cancelAtPeriodEnd,state.cancelledAt,state.failedAt,state.providerStatus,state.accessEndsAt]
  );
  await client.query(
    `INSERT INTO payment_transactions (company_id, subscription_id, plan_id, provider, provider_reference,
      provider_transaction_id, market, billing_cycle, currency, amount_minor, status, customer_email, paid_at)
     VALUES ($1,$2,$3,'gumroad',$4,$4,'international',$8,'USD',$5,'successful',$6,$7)`,
    [claim.company_id, subscription.rows[0].id, plan.rows[0].id, sale.id, sale.price, sale.email, new Date(sale.raw.created_at), billingCycle(state.payments.find(p=>p.sale.id===sale.id).recurrence)]
  );
  await client.query("UPDATE gumroad_purchase_claims SET status='approved', updated_at=NOW() WHERE id=$1", [claim.id]);
  await client.query("COMMIT");
  console.log(JSON.stringify({ success: true, companyId: claim.company_id, periodEnd: periodEnd.toISOString() }));
} catch (error) {
  if (client) await client.query("ROLLBACK").catch(() => {});
  console.error("Approval refused:", error.message);
  process.exitCode = 1;
} finally {
  client?.release();
  await pool.end();
}

