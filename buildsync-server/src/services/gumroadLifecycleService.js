// Pure, conservative subscription lifecycle decisions.
// No payment notification alone can extend a term or restore access.
export function decideGumroadLifecycle({ subscription, verifiedSale, now = new Date() }) {
  if (!subscription || subscription.provider !== "gumroad") {
    return { action: "ignore", reason: "NOT_GUMROAD" };
  }
  if (!verifiedSale || verifiedSale.subscriptionId !== subscription.provider_subscription_code) {
    return { action: "manual_review", reason: "SUBSCRIPTION_ID_MISMATCH" };
  }
  if (verifiedSale.refunded || verifiedSale.chargebacked || verifiedSale.disputed) {
    return { action: "manual_review", reason: "PAYMENT_REVERSAL" };
  }
  const end = subscription.current_period_end && new Date(subscription.current_period_end);
  if (!end || !Number.isFinite(end.getTime())) {
    return { action: "manual_review", reason: "INVALID_PAID_THROUGH_DATE" };
  }
  // Gumroad sale responses must not be assumed to represent cancellation,
  // recurring payment success or an authoritative paid-through timestamp.
  if (end.getTime() <= new Date(now).getTime()) {
    return { action: "expire", reason: "PAID_THROUGH_DATE_PASSED" };
  }
  return { action: "retain", reason: "WITHIN_PAID_PERIOD" };
}
