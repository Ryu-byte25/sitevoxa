-- Automatic post-payment SiteVoxa workspace activation.
ALTER TABLE gumroad_purchase_claims
  ALTER COLUMN claimed_by DROP NOT NULL;

CREATE TABLE IF NOT EXISTS gumroad_activation_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  subscription_id UUID NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_gumroad_activation_subscription
  ON gumroad_activation_tokens(subscription_id);
CREATE INDEX IF NOT EXISTS idx_gumroad_activation_email
  ON gumroad_activation_tokens(email);
