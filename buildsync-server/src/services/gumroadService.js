import { validGumroadId, gumroadTrue } from "./gumroadBilling.js";
import { validatePaidPeriod } from "./gumroadLifecycle.js";
const GUMROAD_API_BASE = "https://api.gumroad.com/v2";

export function normalizeGumroadSale(payload) {
  const sale = payload?.sale;
  if (payload?.success !== true || !sale || typeof sale !== "object") {
    throw new Error("GUMROAD_SALE_NOT_VERIFIED");
  }
  const id = String(sale.id || "").trim();
  const productId = String(sale.product_id || "").trim();
  const email = String(sale.email || "").trim().toLowerCase();
  const currency = String(sale.currency || "").trim().toLowerCase();
  const price = Number(sale.price);
  if (!id || !productId || !email || !Number.isSafeInteger(price) || price < 0) {
    throw new Error("GUMROAD_SALE_INCOMPLETE");
  }
  return {
    id, productId, email, currency, price,
    refunded: sale.refunded === true || sale.refunded === "true",
    chargebacked: gumroadTrue(sale.chargebacked) || gumroadTrue(sale.chargedback),
    disputed: gumroadTrue(sale.disputed) && !gumroadTrue(sale.dispute_won),
    subscriptionId: sale.subscription_id ? String(sale.subscription_id) : null,
    raw: sale,
  };
}

export async function fetchVerifiedGumroadSale(saleId, { token = process.env.GUMROAD_ACCESS_TOKEN, fetchImpl = fetch } = {}) {
  if (!token) throw new Error("GUMROAD_NOT_CONFIGURED");
  const id = String(saleId || "").trim();
  if (!validGumroadId(id)) throw new Error("INVALID_GUMROAD_SALE_ID");
  const url = new URL(`${GUMROAD_API_BASE}/sales/${encodeURIComponent(id)}`);
  const response = await fetchImpl(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`GUMROAD_API_HTTP_${response.status}`);
  const sale = normalizeGumroadSale(await response.json());
  if (sale.id !== id) throw new Error("GUMROAD_SALE_ID_MISMATCH");
  return sale;
}

// The billing intervals below must match the published Gumroad product settings.
// Reject unknown intervals rather than granting access for an unexpected amount.
export function validateEnterpriseGumroadSale(sale, {
  productId = process.env.GUMROAD_ENTERPRISE_PRODUCT_ID,
} = {}) {
  return validatePaidPeriod(sale, { productId });
}

