import test from "node:test";
import assert from "node:assert/strict";
import { auditGumroadSubscription } from "../src/services/gumroadReconciliation.js";
const sale = {
  id: "sale1", productId: "product1", subscriptionId: "sub1",
  currency: "usd", price: 500000, refunded: false,
  chargebacked: false, disputed: false, raw: { recurrence: "yearly" },
};
test("retains access during verified paid period without extending it", async () => {
  const result = await auditGumroadSubscription({
    provider: "gumroad", provider_subscription_code: "sub1",
    current_period_end: "2026-11-01T00:00:00Z",
  }, "sale1", { fetchSale: async () => sale, productId: "product1", now: new Date("2026-10-15") });
  assert.deepEqual(result, { action: "retain", reason: "WITHIN_PAID_PERIOD" });
});
test("expired subscriptions cannot renew from a historical sale alone", async () => {
  const result = await auditGumroadSubscription({
    provider: "gumroad", provider_subscription_code: "sub1",
    current_period_end: "2026-10-01T00:00:00Z",
  }, "sale1", { fetchSale: async () => sale, productId: "product1", now: new Date("2026-10-15") });
  assert.equal(result.action, "expire");
});
test("mismatched subscriptions require review", async () => {
  const result = await auditGumroadSubscription({
    provider: "gumroad", provider_subscription_code: "other",
    current_period_end: "2026-11-01T00:00:00Z",
  }, "sale1", { fetchSale: async () => sale, productId: "product1", now: new Date("2026-10-15") });
  assert.equal(result.action, "manual_review");
});
