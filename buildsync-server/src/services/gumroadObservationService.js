import crypto from "node:crypto";

export function gumroadObservation(sale, eventType = "sale") {
  if (!sale?.id || !sale.subscriptionId || !sale.email) {
    throw new Error("GUMROAD_SALE_INCOMPLETE");
  }
  const raw = sale.raw || {};
  const normalizedEvent = String(eventType).slice(0, 120);
  const dates = {
    cancelledAt: raw.subscription_cancelled_at || null,
    failedAt: raw.subscription_failed_at || null,
    endedAt: raw.subscription_ended_at || null,
  };
  const fingerprint = crypto.createHash("sha256").update(JSON.stringify({
    saleId: sale.id, subscriptionId: sale.subscriptionId,
    eventType: normalizedEvent, refunded: sale.refunded,
    disputed: sale.disputed, chargebacked: sale.chargebacked, ...dates,
  })).digest("hex");
  return { saleId: sale.id, subscriptionId: sale.subscriptionId,
    buyerEmail: sale.email, eventType: normalizedEvent, fingerprint,
    refunded: Boolean(sale.refunded), disputed: Boolean(sale.disputed),
    chargebacked: Boolean(sale.chargebacked), ...dates };
}

export async function recordGumroadObservation(db, sale, eventType) {
  const o = gumroadObservation(sale, eventType);
  // Existing Render startup does not run migrations. Provision the new
  // isolated table idempotently before recording the first notification.
  await db.query(`CREATE TABLE IF NOT EXISTS gumroad_lifecycle_observations (
    id BIGSERIAL PRIMARY KEY, sale_id TEXT NOT NULL,
    subscription_id TEXT NOT NULL, event_type TEXT NOT NULL,
    event_fingerprint TEXT NOT NULL UNIQUE,
    verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    buyer_email TEXT NOT NULL, is_refunded BOOLEAN NOT NULL DEFAULT FALSE,
    is_disputed BOOLEAN NOT NULL DEFAULT FALSE,
    is_chargebacked BOOLEAN NOT NULL DEFAULT FALSE,
    cancelled_at TIMESTAMPTZ, failed_at TIMESTAMPTZ, ended_at TIMESTAMPTZ,
    processing_status TEXT NOT NULL DEFAULT 'pending_review',
    CHECK (processing_status IN ('pending_review','processed','ignored'))
  )`);
  const result = await db.query(
    `INSERT INTO gumroad_lifecycle_observations
      (sale_id,subscription_id,event_type,event_fingerprint,buyer_email,
       is_refunded,is_disputed,is_chargebacked,cancelled_at,failed_at,ended_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (event_fingerprint) DO NOTHING RETURNING id`,
    [o.saleId,o.subscriptionId,o.eventType,o.fingerprint,o.buyerEmail,
      o.refunded,o.disputed,o.chargebacked,o.cancelledAt,o.failedAt,o.endedAt]
  );
  return { recorded: Boolean(result.rows[0]), fingerprint: o.fingerprint };
}
