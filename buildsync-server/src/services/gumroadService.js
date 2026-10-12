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
    chargebacked: sale.chargebacked === true || sale.chargebacked === "true",
    disputed: sale.disputed === true || sale.disputed === "true",
    subscriptionId: sale.subscription_id ? String(sale.subscription_id) : null,
    raw: sale,
  };
}

export async function fetchVerifiedGumroadSale(saleId, { token = process.env.GUMROAD_ACCESS_TOKEN, fetchImpl = fetch } = {}) {
  if (!token) throw new Error("GUMROAD_NOT_CONFIGURED");
  const id = String(saleId || "").trim();
  if (!/^[a-zA-Z0-9_-]{1,200}$/.test(id)) throw new Error("INVALID_GUMROAD_SALE_ID");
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

export function validateEnterpriseGumroadSale(sale, {
  productId = process.env.GUMROAD_ENTERPRISE_PRODUCT_ID,
  amountMinor = process.env.GUMROAD_ENTERPRISE_AMOUNT_MINOR || "500000",
  currency = "usd",
} = {}) {
  if (!productId) throw new Error("GUMROAD_ENTERPRISE_PRODUCT_NOT_CONFIGURED");
  if (sale.productId !== productId) throw new Error("GUMROAD_PRODUCT_MISMATCH");
  if (sale.currency !== currency) throw new Error("GUMROAD_CURRENCY_MISMATCH");
  if (sale.price !== Number(amountMinor)) throw new Error("GUMROAD_AMOUNT_MISMATCH");
  if (sale.refunded || sale.chargebacked || sale.disputed) throw new Error("GUMROAD_PAYMENT_REVERSED");
  return true;
}
