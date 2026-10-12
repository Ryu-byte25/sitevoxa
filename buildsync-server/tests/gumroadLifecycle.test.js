import test from "node:test";
import assert from "node:assert/strict";
import { decideGumroadLifecycle } from "../src/services/gumroadLifecycleService.js";

const subscription = { provider: "gumroad", provider_subscription_code: "sub-1", current_period_end: "2027-10-12T00:00:00Z" };
const verifiedSale = { subscriptionId: "sub-1", refunded: false, chargebacked: false, disputed: false };
const now = new Date("2026-10-12T00:00:00Z");

test("retains valid paid access before expiry", () => {
  assert.equal(decideGumroadLifecycle({ subscription, verifiedSale, now }).action, "retain");
});
test("does not silently activate or extend expired access", () => {
  assert.equal(decideGumroadLifecycle({ subscription: { ...subscription, current_period_end: "2025-01-01" }, verifiedSale, now }).action, "expire");
});
test("flags refunded, chargeback and disputed sales for review", () => {
  for (const flag of ["refunded", "chargebacked", "disputed"]) {
    assert.equal(decideGumroadLifecycle({ subscription, verifiedSale: { ...verifiedSale, [flag]: true }, now }).action, "manual_review");
  }
});
test("never trusts a sale for a different subscription", () => {
  assert.equal(decideGumroadLifecycle({ subscription, verifiedSale: { ...verifiedSale, subscriptionId: "other" }, now }).action, "manual_review");
});
test("rejects missing or invalid paid-through dates", () => {
  assert.equal(decideGumroadLifecycle({ subscription: { ...subscription, current_period_end: null }, verifiedSale, now }).action, "manual_review");
});
