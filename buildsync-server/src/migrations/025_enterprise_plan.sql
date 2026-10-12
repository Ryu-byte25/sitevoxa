-- Add Enterprise plan without modifying or revoking existing accounts.
-- Demo accounts are represented by the absence of a paid subscription.
INSERT INTO subscription_plans (code, name, is_active)
VALUES ('enterprise', 'Enterprise', TRUE)
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name, is_active = TRUE, updated_at = NOW();

-- Gumroad subscription IDs must not be assigned to multiple companies.
CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_gumroad_unique
ON subscriptions (provider_subscription_code)
WHERE provider = 'gumroad' AND provider_subscription_code IS NOT NULL;

-- A verified sale cannot be linked to two different companies.
CREATE UNIQUE INDEX IF NOT EXISTS idx_gumroad_transaction_id_unique
ON payment_transactions (provider_transaction_id)
WHERE provider = 'gumroad' AND provider_transaction_id IS NOT NULL;
