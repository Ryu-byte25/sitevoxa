CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS demo_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(160) NOT NULL,
  email VARCHAR(255) NOT NULL,
  company VARCHAR(255) NOT NULL,
  message TEXT,
  interested_plan VARCHAR(40),
  source VARCHAR(80) NOT NULL DEFAULT 'marketing_website',
  status VARCHAR(40) NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT demo_leads_status_check CHECK (status IN ('new','contacted','demo_scheduled','converted','lost')),
  CONSTRAINT demo_leads_plan_check CHECK (interested_plan IS NULL OR interested_plan IN ('starter','professional','business','enterprise'))
);

CREATE INDEX IF NOT EXISTS idx_demo_leads_created_at ON demo_leads(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_demo_leads_status ON demo_leads(status);
CREATE INDEX IF NOT EXISTS idx_demo_leads_email ON demo_leads(LOWER(email));