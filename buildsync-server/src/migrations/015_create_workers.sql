-- ============================================================
-- SiteVoxa Workers
-- Migration: create_workers
--
-- Workers are workforce profiles attached to an existing
-- company_members record.
-- ============================================================

CREATE TABLE IF NOT EXISTS workers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL
        REFERENCES companies(id)
        ON DELETE CASCADE,

    company_member_id UUID NOT NULL
        REFERENCES company_members(id)
        ON DELETE CASCADE,

    trade VARCHAR(100),
    employment_status VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (
            employment_status IN (
                'active',
                'inactive',
                'on_leave'
            )
        ),

    availability VARCHAR(30) NOT NULL DEFAULT 'available'
        CHECK (
            availability IN (
                'available',
                'assigned',
                'unavailable'
            )
        ),

    hire_date DATE,

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT workers_company_member_unique
        UNIQUE (company_id, company_member_id)
);


-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_workers_company_id
    ON workers(company_id);

CREATE INDEX IF NOT EXISTS idx_workers_company_member_id
    ON workers(company_member_id);

CREATE INDEX IF NOT EXISTS idx_workers_trade
    ON workers(trade);

CREATE INDEX IF NOT EXISTS idx_workers_employment_status
    ON workers(employment_status);

CREATE INDEX IF NOT EXISTS idx_workers_availability
    ON workers(availability);


-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION update_workers_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;


DROP TRIGGER IF EXISTS workers_updated_at
ON workers;


CREATE TRIGGER workers_updated_at
BEFORE UPDATE ON workers
FOR EACH ROW
EXECUTE FUNCTION update_workers_updated_at();