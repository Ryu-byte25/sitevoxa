// Companies with no commercial subscription retain the existing demo experience.
// A lapsed commercial company must never silently become a demo company.
export function companyAccess(subscription, now = Date.now()) {
  if (!subscription) return { allowed: true, kind: 'demo', plan: 'demo' };
  const end = new Date(subscription.current_period_end || NaN).getTime();
  const lifecycleEnd = new Date(subscription.provider_access_ends_at || NaN).getTime();
  const effectiveEnd = Number.isFinite(lifecycleEnd) ? Math.min(end, lifecycleEnd) : end;
  const allowed = ['active', 'past_due'].includes(subscription.status) &&
    Number.isFinite(effectiveEnd) && effectiveEnd > Number(now);
  return { allowed, kind: allowed ? 'paid' : 'blocked', plan: subscription.plan_code,
    expiresAt: Number.isFinite(effectiveEnd) ? new Date(effectiveEnd).toISOString() : null };
}

export async function loadCompanyAccess(db, companyId, now) {
  if (!companyId) return { allowed: false, kind: 'blocked' };
  const { rows } = await db.query(`SELECT s.*, sp.code AS plan_code FROM subscriptions s
    JOIN subscription_plans sp ON sp.id=s.plan_id WHERE s.company_id=$1`, [companyId]);
  return companyAccess(rows[0], now);
}

// Recovery routes remain reachable for a lapsed company.
export function isBillingRecoveryPath(path) {
  return /^\/api\/(?:auth|payments|companies)(?:\/|$)/.test(path);
}
