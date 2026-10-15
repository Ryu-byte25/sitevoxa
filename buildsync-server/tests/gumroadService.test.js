import test from "node:test";
import assert from "node:assert/strict";
import { fetchVerifiedGumroadSale, validateEnterpriseGumroadSale } from "../src/services/gumroadService.js";

const verified = { success: true, sale: { id: "sale_123", product_id: "product_abc", email: "buyer@example.com", currency: "usd", price: 500000, subscription_id: "sub_123", recurrence: "yearly", refunded: false } };
const fetchImpl = async () => ({ ok: true, json: async () => verified });

test("verified sale must match the requested ID", async () => {
  const sale = await fetchVerifiedGumroadSale("sale_123", { token: "test-token", fetchImpl });
  assert.equal(sale.email, "buyer@example.com");
  assert.equal(validateEnterpriseGumroadSale(sale, { productId: "product_abc" }).recurrence, "yearly");
});
test("rejects wrong product, currency, price and reversed payments", async () => {
  const sale = await fetchVerifiedGumroadSale("sale_123", { token: "test-token", fetchImpl });
  assert.throws(() => validateEnterpriseGumroadSale(sale, { productId: "other" }), /PRODUCT_MISMATCH/);
  assert.throws(() => validateEnterpriseGumroadSale({ ...sale, currency: "ngn" }, { productId: "product_abc" }), /CURRENCY_MISMATCH/);
  assert.throws(() => validateEnterpriseGumroadSale({ ...sale, price: 100 }, { productId: "product_abc" }), /PLAN_MISMATCH/);
  assert.throws(() => validateEnterpriseGumroadSale({ ...sale, refunded: true }, { productId: "product_abc" }), /PAYMENT_REVERSED/);
});
test("rejects API mismatch and unverified API response", async () => {
  await assert.rejects(fetchVerifiedGumroadSale("different", { token: "test-token", fetchImpl }), /SALE_ID_MISMATCH/);
  await assert.rejects(fetchVerifiedGumroadSale("sale_123", { token: "test-token", fetchImpl: async () => ({ ok: true, json: async () => ({ success: false }) }) }), /NOT_VERIFIED/);
});
