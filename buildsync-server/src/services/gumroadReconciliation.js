import { fetchVerifiedGumroadSale, validateEnterpriseGumroadSale } from "./gumroadService.js";
import { decideGumroadLifecycle } from "./gumroadLifecycleService.js";

// This is deliberately a read-only reconciliation. Gumroad sale responses do
// not prove the paid-through timestamp, and must never extend entitlements.
export async function auditGumroadSubscription(subscription, saleId, {
  fetchSale = fetchVerifiedGumroadSale, now = new Date(), productId = process.env.GUMROAD_ENTERPRISE_PRODUCT_ID,
} = {}) {
  if (!subscription || subscription.provider !== "gumroad") {
    return { action: "ignore", reason: "NOT_GUMROAD" };
  }
  const verifiedSale = await fetchSale(saleId);
  validateEnterpriseGumroadSale(verifiedSale, { productId });
  return decideGumroadLifecycle({ subscription, verifiedSale, now });
}
