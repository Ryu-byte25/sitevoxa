import test from "node:test";
import assert from "node:assert/strict";
import { validatePaidPeriod, calculateEntitlement } from "../src/services/gumroadLifecycle.js";
const sale = (recurrence, price) => ({
  productId: "enterprise", currency: "usd", subscriptionId: "sub1",
  price, refunded: false, chargebacked: false, disputed: false, raw: { recurrence },
});
test("accepts configured subscription intervals", () => {
  for (const [period, amount] of [["monthly",49900],["every_6_months",275000],["yearly",500000]]) {
    assert.equal(validatePaidPeriod(sale(period,amount), { productId:"enterprise" }).recurrence,period);
  }
});
test("rejects mismatched prices and missing subscriptions", () => {
  assert.throws(() => validatePaidPeriod(sale("monthly",500000),{productId:"enterprise"}), /PLAN_MISMATCH/);
  assert.throws(() => validatePaidPeriod({...sale("yearly",500000),subscriptionId:null},{productId:"enterprise"}),/SUBSCRIPTION_REQUIRED/);
});
test("revokes reversed payments", () => {
  assert.equal(calculateEntitlement({...sale("monthly",49900),refunded:true}).allowed,false);
});
test("expires at paid-through date", () => {
  const s=sale("monthly",49900);
  assert.equal(calculateEntitlement(s,{now:new Date("2026-10-15"),paidThrough:"2026-10-16"}).allowed,true);
  assert.equal(calculateEntitlement(s,{now:new Date("2026-10-17"),paidThrough:"2026-10-16"}).allowed,false);
});
test("fails closed when no paid-through date exists", () => {
  assert.equal(calculateEntitlement(sale("monthly",49900)).allowed,false);
});
