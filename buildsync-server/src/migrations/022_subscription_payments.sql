-- ============================================
-- SiteVoxa Subscription & Payment Foundation
-- Migration: 022_subscription_payments
-- ============================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Commercial plan catalogue. Prices remain authoritative in server config;
-- this table gives subscriptions a stable relational plan identity.
CREATE TABLE IF NOT EXISTS subscription_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO subscription_plans (code, name)
VALUES
    ('starter', 'Starter'),
    ('professional', 'Professional'),
    ('business', 'Business')
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name,
    is_active = TRUE,
    updated_at = NOW();

-- One current subscription record per company. Historical payment activity
-- remains in payment_transactions even when plan/status changes.
CREATE TABLE IF NOT EXISTS subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES subscription_plans(id) ON DELETE RESTRICT,
    market VARCHAR(30) NOT NULL CHECK (market IN ('nigeria', 'international')),
    billing_cycle VARCHAR(20) NOT NULL CHECK (billing_cycle IN ('monthly', 'annual')),
    currency VARCHAR(3) NOT NULL CHECK (currency IN ('NGN', 'USD')),
    status VARCHAR(30) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'active', 'past_due', 'cancelled', 'expired')),
    provider VARCHAR(50),
    provider_customer_code VARCHAR(255),
    provider_subscription_code VARCHAR(255),
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
    cancelled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_company_subscription UNIQUE (company_id)
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_company
    ON subscriptions(company_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status
    ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_provider_subscription
    ON subscriptions(provider, provider_subscription_code);

-- Every checkout/payment attempt is recorded independently.
-- amount_minor is always stored in the currency's smallest unit (kobo/cents).
CREATE TABLE IF NOT EXISTS payment_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
    plan_id UUID NOT NULL REFERENCES subscription_plans(id) ON DELETE RESTRICT,
    provider VARCHAR(50) NOT NULL,
    provider_reference VARCHAR(255) NOT NULL,
    provider_transaction_id VARCHAR(255),
    market VARCHAR(30) NOT NULL CHECK (market IN ('nigeria', 'international')),
    billing_cycle VARCHAR(20) NOT NULL CHECK (billing_cycle IN ('monthly', 'annual')),
    currency VARCHAR(3) NOT NULL CHECK (currency IN ('NGN', 'USD')),
    amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
    status VARCHAR(30) NOT NULL DEFAULT 'initialized'
        CHECK (status IN ('initialized', 'pending', 'successful', 'failed', 'abandoned', 'refunded')),
    customer_email VARCHAR(255),
    paid_at TIMESTAMPTZ,
    provider_payload JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_payment_provider_reference UNIQUE (provider, provider_reference)
);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_company
    ON payment_transactions(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_subscription
    ON payment_transactions(subscription_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_status
    ON payment_transactions(status);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_provider_transaction
    ON payment_transactions(provider, provider_transaction_id);

-- Raw provider events are persisted before business logic is applied.
-- The provider/event identity makes webhook handling idempotent.
CREATE TABLE IF NOT EXISTS payment_webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider VARCHAR(50) NOT NULL,
    provider_event_id VARCHAR(255) NOT NULL,
    event_type VARCHAR(120) NOT NULL,
    provider_reference VARCHAR(255),
    signature_verified BOOLEAN NOT NULL DEFAULT FALSE,
    processing_status VARCHAR(30) NOT NULL DEFAULT 'received'
        CHECK (processing_status IN ('received', 'processed', 'ignored', 'failed')),
    payload JSONB NOT NULL,
    error_message TEXT,
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    CONSTRAINT unique_payment_webhook_event UNIQUE (provider, provider_event_id)
);

CREATE INDEX IF NOT EXISTS idx_payment_webhook_reference
    ON payment_webhook_events(provider, provider_reference);
CREATE INDEX IF NOT EXISTS idx_payment_webhook_processing
    ON payment_webhook_events(processing_status, received_at);
