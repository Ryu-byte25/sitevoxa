-- Store independently verified Gumroad lifecycle observations without altering
-- paid-through access until an authoritative renewal is reconciled.
CREATE TABLE IF NOT EXISTS gumroad_lifecycle_observations (
  id BIGSERIAL PRIMARY KEY,
  sale_id TEXT NOT NULL,
  subscription_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  event_fingerprint TEXT NOT NULL UNIQUE,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  buyer_email TEXT NOT NULL,
  is_refunded BOOLEAN NOT NULL DEFAULT FALSE,
  is_disputed BOOLEAN NOT NULL DEFAULT FALSE,
  is_chargebacked BOOLEAN NOT NULL DEFAULT FALSE,
  cancelled_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  processing_status TEXT NOT NULL DEFAULT 'pending_review',
  CHECK (processing_status IN ('pending_review','processed','ignored'))
);
CREATE INDEX IF NOT EXISTS idx_gumroad_observations_subscription
ON gumroad_lifecycle_observations (subscription_id, verified_at DESC);
