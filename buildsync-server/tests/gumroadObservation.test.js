import test from "node:test";
import assert from "node:assert/strict";
import { gumroadObservation, recordGumroadObservation } from "../src/services/gumroadObservationService.js";
const sale = {
  id: "sale1", subscriptionId: "sub1", email: "buyer@example.com",
  refunded: false, disputed: false, chargebacked: false,
  raw: { subscription_cancelled_at: "2026-10-15T00:00:00Z" },
};
test("identical deliveries produce an identical deduplication key", () => {
  const first = gumroadObservation(sale, "subscription_cancelled");
  assert.equal(first.fingerprint, gumroadObservation(sale, "subscription_cancelled").fingerprint);
  assert.equal(first.cancelledAt, "2026-10-15T00:00:00Z");
  assert.notEqual(first.fingerprint, gumroadObservation({ ...sale, refunded: true }, "subscription_cancelled").fingerprint);
});
test("observations never change company entitlements", async () => {
  const queries = [];
  const db = { query: async (sql, params) => {
    queries.push({ sql, params });
    return { rows: [{ id: 1 }] };
  } };
  const result = await recordGumroadObservation(db, sale, "subscription_cancelled");
  assert.equal(result.recorded, true);
  assert.match(queries[0].sql, /ON CONFLICT \(event_fingerprint\) DO NOTHING/);
  assert.doesNotMatch(queries[0].sql, /UPDATE subscriptions/i);
});

