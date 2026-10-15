import { normalizeRecurrence, validatePaidPeriod } from './gumroadLifecycle.js';

export const validGumroadId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,198}={0,2}$/.test(value);
export const gumroadTrue = value => value === true || value === 'true';
export function checkedDate(value, optional = false) {
  if (optional && value == null) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT/.test(value) || !Number.isFinite(Date.parse(value))) {
    throw new Error('GUMROAD_INVALID_DATE');
  }
  return new Date(value);
}
export function addBillingMonths(start, months) {
  const end = new Date(start);
  const day = end.getUTCDate();
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + months);
  const last = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
  end.setUTCDate(Math.min(day, last));
  return end;
}

// Snapshot inputs are exclusively authenticated API responses, never webhook fields.
export function billingSnapshot(subscriber, sales, { productId, now = new Date() } = {}) {
  if (!subscriber || !validGumroadId(subscriber.id) || subscriber.product_id !== productId ||
      !Array.isArray(subscriber.purchase_ids) || !subscriber.purchase_ids.length ||
      new Set(subscriber.purchase_ids).size !== subscriber.purchase_ids.length ||
      subscriber.purchase_ids.length !== sales.length) throw new Error('GUMROAD_SUBSCRIBER_INCOMPLETE');
  const recurrence = normalizeRecurrence(subscriber.recurrence);
  const email = String(subscriber.email || subscriber.user_email || '').trim().toLowerCase();
  if (!email) throw new Error('GUMROAD_BUYER_MISSING');
  const ends = ['cancelled_at','failed_at','ended_at'].map(k => checkedDate(subscriber[k], true)).filter(Boolean);
  const accessEndsAt = ends.length ? new Date(Math.min(...ends.map(Number))) : null;
  const cancelledAt = checkedDate(subscriber.user_requested_cancellation_at, true);
  const failedAt = checkedDate(subscriber.failed_at, true);
  const payments = sales.map(sale => {
    if (!subscriber.purchase_ids.includes(sale.id) || sale.subscriptionId !== subscriber.id ||
        sale.productId !== productId || sale.email !== email) throw new Error('GUMROAD_PURCHASE_MISMATCH');
    const period = validatePaidPeriod({ ...sale, refunded: false, disputed: false, chargebacked: false }, { productId });
    // Each sale carries the interval purchased at that time, even after a plan change.
    const start = checkedDate(sale.raw.created_at);
    if (start > now) throw new Error('GUMROAD_FUTURE_PAYMENT');
    if (gumroadTrue(sale.raw.is_preorder_authorization) || gumroadTrue(sale.raw.is_free_trial_purchase) ||
        sale.raw.paid === false || sale.raw.paid === 'false') throw new Error('GUMROAD_UNPAID_PURCHASE');
    const reversed = sale.refunded || sale.chargebacked || sale.disputed || gumroadTrue(sale.raw.access_revoked);
    return { sale, start, end: addBillingMonths(start, period.months), reversed, recurrence: period.recurrence };
  });
  const latest = payments.filter(p => !p.reversed).sort((a,b) => b.end-a.end || b.start-a.start)[0];
  const end = latest?.end || null;
  const effectiveEnd = end && accessEndsAt ? new Date(Math.min(+end,+accessEndsAt)) : end;
  const failed = failedAt || ['pending_failure','failed_payment','payment_method_update_required'].includes(subscriber.status);
  const cancelled = cancelledAt || subscriber.cancelled_at || subscriber.status === 'pending_cancellation' || subscriber.status === 'cancelled';
  const known = ['alive','pending_cancellation','pending_failure','failed_payment','payment_method_update_required','cancelled','fixed_subscription_period_ended'];
  if (!known.includes(subscriber.status)) throw new Error('GUMROAD_UNKNOWN_STATUS');
  const status = !effectiveEnd || effectiveEnd <= now
    ? (failed ? 'past_due' : cancelled ? 'cancelled' : 'expired')
    : failed ? 'past_due' : 'active';
  return { email, recurrence, payments, latest, status, periodStart: latest?.start || null,
    periodEnd: end, accessEndsAt, cancelledAt: cancelledAt || checkedDate(subscriber.cancelled_at, true),
    failedAt, cancelAtPeriodEnd: Boolean(cancelled), providerStatus: subscriber.status };
}
