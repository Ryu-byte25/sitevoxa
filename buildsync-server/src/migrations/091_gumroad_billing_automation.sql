ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS provider_status TEXT;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS provider_access_ends_at TIMESTAMPTZ;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS payment_failed_at TIMESTAMPTZ;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS provider_verified_at TIMESTAMPTZ;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS provider_last_error TEXT;
ALTER TABLE subscriptions DROP CONSTRAINT IF EXISTS subscriptions_billing_cycle_check;
ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_billing_cycle_check
  CHECK (billing_cycle IN ('monthly','semiannual','annual'));
ALTER TABLE payment_transactions DROP CONSTRAINT IF EXISTS payment_transactions_billing_cycle_check;
ALTER TABLE payment_transactions ADD CONSTRAINT payment_transactions_billing_cycle_check
  CHECK (billing_cycle IN ('monthly','semiannual','annual'));
CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_gumroad_identity
  ON subscriptions(provider_subscription_code) WHERE provider='gumroad';
