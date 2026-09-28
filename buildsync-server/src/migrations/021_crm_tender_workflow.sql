-- ============================================================
-- SiteVoxa CRM & Tender Workflow
-- Migration: 021_crm_tender_workflow.sql
--
-- Extends:
--   - CRM opportunities
--
-- Adds:
--   - Tenders
--   - Tender documents
--   - Tender activity history
--   - CRM -> Tender relationship
--   - Tender -> Project relationship
-- ============================================================


CREATE EXTENSION IF NOT EXISTS pgcrypto;


-- ============================================================
-- 1. EXTEND CRM OPPORTUNITIES
-- ============================================================

ALTER TABLE crm_opportunities
ADD COLUMN IF NOT EXISTS client_id UUID
REFERENCES clients(id)
ON DELETE SET NULL;

ALTER TABLE crm_opportunities
ADD COLUMN IF NOT EXISTS assigned_to UUID
REFERENCES users(id)
ON DELETE SET NULL;

ALTER TABLE crm_opportunities
ADD COLUMN IF NOT EXISTS created_by UUID
REFERENCES users(id)
ON DELETE SET NULL;

ALTER TABLE crm_opportunities
ADD COLUMN IF NOT EXISTS source VARCHAR(80);

ALTER TABLE crm_opportunities
ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(60);

ALTER TABLE crm_opportunities
ADD COLUMN IF NOT EXISTS location VARCHAR(500);

CREATE INDEX IF NOT EXISTS idx_crm_client
ON crm_opportunities(client_id);

CREATE INDEX IF NOT EXISTS idx_crm_assigned_to
ON crm_opportunities(assigned_to);

CREATE INDEX IF NOT EXISTS idx_crm_stage
ON crm_opportunities(company_id, stage);


-- ============================================================
-- 2. TENDERS
-- ============================================================

CREATE TABLE IF NOT EXISTS tenders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL
        REFERENCES companies(id)
        ON DELETE CASCADE,

    opportunity_id UUID
        REFERENCES crm_opportunities(id)
        ON DELETE SET NULL,

    client_id UUID
        REFERENCES clients(id)
        ON DELETE SET NULL,

    project_id UUID
        REFERENCES projects(id)
        ON DELETE SET NULL,

    tender_number VARCHAR(120),

    title VARCHAR(255) NOT NULL,

    description TEXT,

    location VARCHAR(500),

    client_name VARCHAR(255),

    contact_name VARCHAR(180),

    contact_email VARCHAR(255),

    contact_phone VARCHAR(60),

    estimated_value NUMERIC(15, 2) NOT NULL DEFAULT 0
        CHECK (estimated_value >= 0),

    bid_amount NUMERIC(15, 2)
        CHECK (
            bid_amount IS NULL
            OR bid_amount >= 0
        ),

    issue_date DATE,

    deadline TIMESTAMPTZ,

    submitted_at TIMESTAMPTZ,

    decision_date DATE,

    status VARCHAR(40) NOT NULL DEFAULT 'draft'
        CHECK (
            status IN (
                'draft',
                'reviewing',
                'preparing',
                'submitted',
                'won',
                'lost',
                'cancelled'
            )
        ),

    priority VARCHAR(20) NOT NULL DEFAULT 'normal'
        CHECK (
            priority IN (
                'low',
                'normal',
                'high',
                'urgent'
            )
        ),

    assigned_to UUID
        REFERENCES users(id)
        ON DELETE SET NULL,

    requirements TEXT,

    submission_method VARCHAR(100),

    submission_reference VARCHAR(180),

    loss_reason TEXT,

    notes TEXT,

    created_by UUID
        REFERENCES users(id)
        ON DELETE SET NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT tenders_company_number_unique
        UNIQUE (company_id, tender_number),

    CONSTRAINT tenders_dates_valid
        CHECK (
            deadline IS NULL
            OR issue_date IS NULL
            OR deadline >= issue_date::timestamp
        )
);


CREATE INDEX IF NOT EXISTS idx_tenders_company
ON tenders(company_id);

CREATE INDEX IF NOT EXISTS idx_tenders_company_status
ON tenders(company_id, status);

CREATE INDEX IF NOT EXISTS idx_tenders_client
ON tenders(client_id);

CREATE INDEX IF NOT EXISTS idx_tenders_opportunity
ON tenders(opportunity_id);

CREATE INDEX IF NOT EXISTS idx_tenders_project
ON tenders(project_id);

CREATE INDEX IF NOT EXISTS idx_tenders_assigned_to
ON tenders(assigned_to);

CREATE INDEX IF NOT EXISTS idx_tenders_deadline
ON tenders(company_id, deadline);


-- ============================================================
-- 3. TENDER DOCUMENTS
-- ============================================================

CREATE TABLE IF NOT EXISTS tender_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL
        REFERENCES companies(id)
        ON DELETE CASCADE,

    tender_id UUID NOT NULL
        REFERENCES tenders(id)
        ON DELETE CASCADE,

    document_type VARCHAR(80) NOT NULL DEFAULT 'other',

    name VARCHAR(255) NOT NULL,

    file_url TEXT NOT NULL,

    file_key TEXT,

    mime_type VARCHAR(150),

    file_size BIGINT
        CHECK (
            file_size IS NULL
            OR file_size >= 0
        ),

    notes TEXT,

    uploaded_by UUID
        REFERENCES users(id)
        ON DELETE SET NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE INDEX IF NOT EXISTS idx_tender_documents_tender
ON tender_documents(tender_id);

CREATE INDEX IF NOT EXISTS idx_tender_documents_company
ON tender_documents(company_id);


-- ============================================================
-- 4. TENDER ACTIVITY HISTORY
-- ============================================================

CREATE TABLE IF NOT EXISTS tender_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL
        REFERENCES companies(id)
        ON DELETE CASCADE,

    tender_id UUID NOT NULL
        REFERENCES tenders(id)
        ON DELETE CASCADE,

    user_id UUID
        REFERENCES users(id)
        ON DELETE SET NULL,

    activity_type VARCHAR(80) NOT NULL,

    message TEXT NOT NULL,

    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE INDEX IF NOT EXISTS idx_tender_activities_tender
ON tender_activities(tender_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_tender_activities_company
ON tender_activities(company_id);


-- ============================================================
-- 5. LINK OPPORTUNITY TO CREATED TENDER
-- ============================================================

ALTER TABLE crm_opportunities
ADD COLUMN IF NOT EXISTS tender_id UUID
REFERENCES tenders(id)
ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_crm_tender
ON crm_opportunities(tender_id);


-- ============================================================
-- 6. UPDATED_AT TRIGGER FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION set_sitevoxa_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


DROP TRIGGER IF EXISTS trg_tenders_updated_at
ON tenders;

CREATE TRIGGER trg_tenders_updated_at
BEFORE UPDATE ON tenders
FOR EACH ROW
EXECUTE FUNCTION set_sitevoxa_updated_at();


-- ============================================================
-- 7. DATA INTEGRITY
-- ============================================================

CREATE UNIQUE INDEX IF NOT EXISTS uq_tender_opportunity
ON tenders(opportunity_id)
WHERE opportunity_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_tender_project
ON tenders(project_id)
WHERE project_id IS NOT NULL;


-- ============================================================
-- 8. USEFUL TENDER PIPELINE VIEW
-- ============================================================

CREATE OR REPLACE VIEW tender_pipeline_summary AS

SELECT
    company_id,

    COUNT(*) AS total_tenders,

    COUNT(*) FILTER (
        WHERE status IN (
            'draft',
            'reviewing',
            'preparing'
        )
    ) AS active_tenders,

    COUNT(*) FILTER (
        WHERE status = 'submitted'
    ) AS submitted_tenders,

    COUNT(*) FILTER (
        WHERE status = 'won'
    ) AS won_tenders,

    COUNT(*) FILTER (
        WHERE status = 'lost'
    ) AS lost_tenders,

    COALESCE(
        SUM(estimated_value),
        0
    ) AS total_estimated_value,

    COALESCE(
        SUM(bid_amount)
        FILTER (
            WHERE status = 'submitted'
        ),
        0
    ) AS submitted_bid_value,

    COALESCE(
        SUM(bid_amount)
        FILTER (
            WHERE status = 'won'
        ),
        0
    ) AS won_bid_value

FROM tenders

GROUP BY company_id;