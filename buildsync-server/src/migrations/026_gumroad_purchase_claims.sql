-- Claims connect a verified Gumroad purchase to an existing company owner.
-- Claims never activate paid access by themselves.
CREATE TABLE IF NOT EXISTS gumroad_purchase_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id VARCHAR(200) NOT NULL UNIQUE,
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  claimed_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  buyer_email VARCHAR(255) NOT NULL,
  product_id VARCHAR(255) NOT NULL,
  amount_minor BIGINT NOT NULL,
  currency VARCHAR(3) NOT NULL,
  subscription_id VARCHAR(255),
  status VARCHAR(30) NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_gumroad_claims_company ON gumroad_purchase_claims(company_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_gumroad_claims_subscription_unique
ON gumroad_purchase_claims(subscription_id) WHERE subscription_id IS NOT NULL;
