import { fetchVerifiedGumroadSubscriber } from './gumroadSubscriberService.js';
import { fetchVerifiedGumroadSale } from './gumroadService.js';
import { billingSnapshot } from './gumroadBilling.js';
import { recordGumroadObservation } from './gumroadObservationService.js';

export const billingCycle = recurrence => ({ monthly:'monthly', every_6_months:'semiannual', yearly:'annual' })[recurrence];

// Serialize BEFORE contacting Gumroad: an older request cannot overwrite a newer snapshot.
// No first activation is possible here; an operator-approved owner claim is required.
export async function syncGumroadSubscription(pool, subscriptionId, {
  fetchSubscriber = fetchVerifiedGumroadSubscriber, fetchSale = fetchVerifiedGumroadSale,
  productId = process.env.GUMROAD_ENTERPRISE_PRODUCT_ID, now = new Date(),
} = {}) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    await db.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`gumroad:${subscriptionId}`]);
    const { rows } = await db.query(`SELECT s.*, g.buyer_email, g.product_id
      FROM subscriptions s JOIN gumroad_purchase_claims g
      ON g.subscription_id=s.provider_subscription_code AND g.company_id=s.company_id
      WHERE s.provider='gumroad' AND s.provider_subscription_code=$1 AND g.status='approved'
      FOR UPDATE OF s, g`, [subscriptionId]);
    if (!rows.length) {
      await db.query('COMMIT');
      return { synced: false, reason:'UNLINKED_SUBSCRIPTION' };
    }
    if (rows.length !== 1) throw new Error('GUMROAD_AMBIGUOUS_COMPANY');
    const linked = rows[0];
    const subscriber = await fetchSubscriber(subscriptionId);
    if (!Array.isArray(subscriber.purchase_ids) || subscriber.purchase_ids.length > 1000) throw new Error('GUMROAD_PURCHASE_LIMIT');
    // Fetch every purchase, including old reversals. No partial snapshot can be committed.
    const sales = [];
    for (const id of subscriber.purchase_ids) sales.push(await fetchSale(id));
    const state = billingSnapshot(subscriber, sales, { productId, now });
    if (linked.product_id !== productId || state.email !== linked.buyer_email.toLowerCase()) throw new Error('GUMROAD_LINK_MISMATCH');
    for (const p of state.payments) {
      const reference = p.sale.id;
      const existing = await db.query(`SELECT company_id, subscription_id FROM payment_transactions
        WHERE provider='gumroad' AND provider_reference=$1 FOR UPDATE`, [reference]);
      if (existing.rows.some(r => r.company_id !== linked.company_id || r.subscription_id !== linked.id)) throw new Error('GUMROAD_PAYMENT_ALREADY_ASSIGNED');
      await db.query(`INSERT INTO payment_transactions
        (company_id,subscription_id,plan_id,provider,provider_reference,provider_transaction_id,
         market,billing_cycle,currency,amount_minor,status,customer_email,paid_at,provider_payload)
        VALUES ($1,$2,$3,'gumroad',$4,$4,'international',$5,'USD',$6,$7,$8,$9,$10::jsonb)
        ON CONFLICT (provider,provider_reference) DO UPDATE SET status=EXCLUDED.status,
          provider_payload=EXCLUDED.provider_payload,updated_at=NOW()`,
      [linked.company_id,linked.id,linked.plan_id,reference,billingCycle(p.recurrence),p.sale.price,
        p.reversed?'refunded':'successful',state.email,p.start,
        JSON.stringify({ independently_verified:true, refunded:p.sale.refunded, disputed:p.sale.disputed,
          chargebacked:p.sale.chargebacked, period_end:p.end.toISOString() })]);
      const observation = await recordGumroadObservation(db, { ...p.sale, raw: { ...p.sale.raw,
        subscription_cancelled_at:subscriber.cancelled_at,
        subscription_failed_at:subscriber.failed_at,subscription_ended_at:subscriber.ended_at } }, 'reconciliation');
      await db.query(`UPDATE gumroad_lifecycle_observations SET processing_status='processed'
        WHERE event_fingerprint=$1`, [observation.fingerprint]);
    }
    await db.query(`UPDATE subscriptions SET status=$2,current_period_start=$3,current_period_end=$4,
      cancel_at_period_end=$5,cancelled_at=$6,payment_failed_at=$7,provider_status=$8,
      provider_access_ends_at=$9,provider_verified_at=NOW(),provider_last_error=NULL,
      billing_cycle=COALESCE($10,billing_cycle),updated_at=NOW() WHERE id=$1`,
    [linked.id,state.status,state.periodStart,state.periodEnd,state.cancelAtPeriodEnd,state.cancelledAt,
      state.failedAt,state.providerStatus,state.accessEndsAt,billingCycle(state.latest?.recurrence)]);
    await db.query('COMMIT');
    return { synced:true, status:state.status, periodEnd:state.periodEnd?.toISOString() || null };
  } catch (error) {
    await db.query('ROLLBACK').catch(() => {});
    await db.query(`UPDATE subscriptions SET provider_last_error=$2 WHERE provider='gumroad'
      AND provider_subscription_code=$1`, [subscriptionId, String(error.message).slice(0,200)]).catch(() => {});
    throw error;
  } finally { db.release(); }
}

export async function reconcileGumroadSubscriptions(pool, options = {}) {
  const { rows } = await pool.query(`SELECT provider_subscription_code FROM subscriptions
    WHERE provider='gumroad' ORDER BY provider_verified_at ASC NULLS FIRST`);
  const result = { checked:0, failed:0 };
  for (const row of rows) {
    try { await syncGumroadSubscription(pool,row.provider_subscription_code,options); result.checked++; }
    catch (error) { result.failed++; console.error('Gumroad reconciliation failed:', error.message); }
  }
  return result;
}
