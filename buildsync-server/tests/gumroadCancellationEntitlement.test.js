import test from "node:test";
import assert from "node:assert/strict";
import { calculateEntitlement } from "../src/services/gumroadLifecycle.js";

test("cancellation retains access until the paid period ends", () => {
  const result = calculateEntitlement(
    { refunded: false, chargebacked: false, disputed: false,
      raw: { subscription_cancelled_at: "2026-11-01T00:00:00Z" } },
    { now: new Date("2026-10-15T00:00:00Z"), paidThrough: "2026-11-01T00:00:00Z" }
  );
  assert.equal(result.allowed, true);
  assert.equal(result.status, "ending");
});

test("failed renewal cannot extend expired paid access", () => {
  const result = calculateEntitlement(
    { refunded: false, chargebacked: false, disputed: false,
      raw: { subscription_failed_at: "2026-10-10T00:00:00Z" } },
    { now: new Date("2026-10-15T00:00:00Z"), paidThrough: "2026-10-01T00:00:00Z" }
  );
  assert.equal(result.allowed, false);
});

test("refunded payment revokes access", () => {
  const result = calculateEntitlement(
    { refunded: true, chargebacked: false, disputed: false, raw: {} },
    { now: new Date("2026-10-15T00:00:00Z"), paidThrough: "2026-11-01T00:00:00Z" }
  );
  assert.equal(result.status, "revoked");
});


test("provider cancellation end date caps paid coverage", () => {
  assert.equal(calculateEntitlement({raw:{subscription_cancelled_at:"2026-10-10T00:00:00Z"}},
    {now:new Date("2026-10-15T00:00:00Z"),paidThrough:"2026-11-01T00:00:00Z"}).allowed,false);
});
test("lifecycle end timestamp alone cannot establish a paid term", () => {
  assert.equal(calculateEntitlement({raw:{subscription_cancelled_at:"2027-01-01T00:00:00Z"}}).allowed,false);
});
