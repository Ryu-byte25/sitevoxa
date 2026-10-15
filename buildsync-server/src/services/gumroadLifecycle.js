// Pure subscription rules. Inputs must come from an independently verified Gumroad API response.
export const BILLING_PERIODS = Object.freeze({
  monthly: Object.freeze({ amountMinor: 49900, months: 1 }),
  every_6_months: Object.freeze({ amountMinor: 275000, months: 6 }),
  yearly: Object.freeze({ amountMinor: 500000, months: 12 }),
});
export function normalizeRecurrence(value) {
  const v = String(value ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  return ({ month: "monthly", six_months: "every_6_months", biannually: "every_6_months", annual: "yearly", annually: "yearly" })[v] || v;
}
export function validatePaidPeriod(sale, { productId, periods = BILLING_PERIODS } = {}) {
  if (!productId || sale.productId !== productId) throw new Error("GUMROAD_PRODUCT_MISMATCH");
  if (sale.currency !== "usd") throw new Error("GUMROAD_CURRENCY_MISMATCH");
  if (!sale.subscriptionId) throw new Error("GUMROAD_SUBSCRIPTION_REQUIRED");
  if (sale.refunded || sale.chargebacked || sale.disputed) throw new Error("GUMROAD_PAYMENT_REVERSED");
  const recurrence = normalizeRecurrence(sale.raw?.subscription_duration || sale.raw?.recurrence);
  const plan = periods[recurrence];
  if (!plan || sale.price !== plan.amountMinor) throw new Error("GUMROAD_PLAN_MISMATCH");
  return { recurrence, ...plan };
}
function parseDate(value) {
  if (!value) return null;
  const n = Date.parse(value);
  return Number.isFinite(n) ? new Date(n) : null;
}
export function calculateEntitlement(verifiedSale, { now = new Date(), paidThrough = null } = {}) {
  if (verifiedSale.refunded || verifiedSale.chargebacked || verifiedSale.disputed) {
    return { status: "revoked", allowed: false, reason: "payment_reversed" };
  }
  const raw = verifiedSale.raw || {};
  // Gumroad documents these fields as effective membership END timestamps.
  // They can cap independently verified paid coverage, never establish payment.
  const ends = [raw.subscription_ended_at, raw.subscription_cancelled_at, raw.subscription_failed_at]
    .map(parseDate).filter(Boolean).sort((a,b) => a-b);
  const paidEnd = parseDate(paidThrough);
  if (!paidEnd) return { status: "needs_reverification", allowed: false, reason: "paid_period_unknown" };
  const effectiveEnd = ends[0] && ends[0] < paidEnd ? ends[0] : paidEnd;
  if (effectiveEnd <= now) return { status: "expired", allowed: false, endsAt: effectiveEnd.toISOString() };
  return { status: raw.subscription_cancelled_at || raw.subscription_failed_at || ends.length ? "ending" : "active", allowed: true, endsAt: effectiveEnd.toISOString() };
}

