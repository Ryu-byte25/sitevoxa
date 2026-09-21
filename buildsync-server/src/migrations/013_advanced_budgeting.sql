-- ============================================================
-- SiteVoxa Budget Evolution
-- Migration: 013_advanced_budgeting
-- ============================================================

-- ============================================================
-- Budget Categories
-- ============================================================

CREATE TABLE IF NOT EXISTS budget_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL,

    project_id UUID NOT NULL,

    name VARCHAR(150) NOT NULL,

    description TEXT,

    allocated_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,

    sort_order INTEGER NOT NULL DEFAULT 0,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_by UUID NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_budget_categories_company
        FOREIGN KEY (company_id)
        REFERENCES companies(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_budget_categories_project
        FOREIGN KEY (project_id)
        REFERENCES projects(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_budget_categories_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT budget_categories_allocated_amount_check
        CHECK (allocated_amount >= 0),

    CONSTRAINT unique_project_budget_category
        UNIQUE (project_id, name)
);

CREATE INDEX IF NOT EXISTS idx_budget_categories_company
ON budget_categories(company_id);

CREATE INDEX IF NOT EXISTS idx_budget_categories_project
ON budget_categories(project_id);

CREATE INDEX IF NOT EXISTS idx_budget_categories_active
ON budget_categories(project_id, is_active);


-- ============================================================
-- Budget Commitments
-- ============================================================

CREATE TABLE IF NOT EXISTS budget_commitments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL,

    project_id UUID NOT NULL,

    budget_category_id UUID,

    created_by UUID NOT NULL,

    title VARCHAR(255) NOT NULL,

    description TEXT,

    vendor_name VARCHAR(255),

    reference_number VARCHAR(150),

    commitment_type VARCHAR(50) NOT NULL DEFAULT 'purchase_order',

    status VARCHAR(50) NOT NULL DEFAULT 'committed',

    amount NUMERIC(15, 2) NOT NULL,

    committed_date DATE NOT NULL DEFAULT CURRENT_DATE,

    expected_date DATE,

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_budget_commitments_company
        FOREIGN KEY (company_id)
        REFERENCES companies(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_budget_commitments_project
        FOREIGN KEY (project_id)
        REFERENCES projects(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_budget_commitments_category
        FOREIGN KEY (budget_category_id)
        REFERENCES budget_categories(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_budget_commitments_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT budget_commitments_amount_check
        CHECK (amount >= 0),

    CONSTRAINT budget_commitments_status_check
        CHECK (
            status IN (
                'draft',
                'committed',
                'partially_paid',
                'paid',
                'cancelled'
            )
        )
);

CREATE INDEX IF NOT EXISTS idx_budget_commitments_company
ON budget_commitments(company_id);

CREATE INDEX IF NOT EXISTS idx_budget_commitments_project
ON budget_commitments(project_id);

CREATE INDEX IF NOT EXISTS idx_budget_commitments_category
ON budget_commitments(budget_category_id);

CREATE INDEX IF NOT EXISTS idx_budget_commitments_status
ON budget_commitments(project_id, status);

CREATE INDEX IF NOT EXISTS idx_budget_commitments_date
ON budget_commitments(committed_date);


-- ============================================================
-- Budget Revisions
-- ============================================================

CREATE TABLE IF NOT EXISTS budget_revisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL,

    project_id UUID NOT NULL,

    created_by UUID NOT NULL,

    previous_budget NUMERIC(15, 2) NOT NULL,

    revised_budget NUMERIC(15, 2) NOT NULL,

    adjustment_amount NUMERIC(15, 2) NOT NULL,

    reason TEXT NOT NULL,

    reference_number VARCHAR(150),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_budget_revisions_company
        FOREIGN KEY (company_id)
        REFERENCES companies(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_budget_revisions_project
        FOREIGN KEY (project_id)
        REFERENCES projects(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_budget_revisions_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT budget_revisions_previous_budget_check
        CHECK (previous_budget >= 0),

    CONSTRAINT budget_revisions_revised_budget_check
        CHECK (revised_budget >= 0)
);

CREATE INDEX IF NOT EXISTS idx_budget_revisions_company
ON budget_revisions(company_id);

CREATE INDEX IF NOT EXISTS idx_budget_revisions_project
ON budget_revisions(project_id);

CREATE INDEX IF NOT EXISTS idx_budget_revisions_created_at
ON budget_revisions(project_id, created_at DESC);


-- ============================================================
-- Add budget category reference to expenses
-- ============================================================

ALTER TABLE expenses
ADD COLUMN IF NOT EXISTS budget_category_id UUID;

ALTER TABLE expenses
ADD CONSTRAINT fk_expenses_budget_category
FOREIGN KEY (budget_category_id)
REFERENCES budget_categories(id)
ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_expenses_budget_category
ON expenses(budget_category_id);


-- ============================================================
-- Add commitment reference to expenses
-- ============================================================

ALTER TABLE expenses
ADD COLUMN IF NOT EXISTS commitment_id UUID;

ALTER TABLE expenses
ADD CONSTRAINT fk_expenses_commitment
FOREIGN KEY (commitment_id)
REFERENCES budget_commitments(id)
ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_expenses_commitment
ON expenses(commitment_id);


-- ============================================================
-- Add useful financial metadata to projects
-- ============================================================

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS contingency_amount NUMERIC(15, 2)
DEFAULT 0;

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS budget_status VARCHAR(50)
DEFAULT 'active';

ALTER TABLE projects
ADD CONSTRAINT projects_contingency_amount_check
CHECK (contingency_amount >= 0);

ALTER TABLE projects
ADD CONSTRAINT projects_budget_status_check
CHECK (
    budget_status IN (
        'draft',
        'active',
        'locked',
        'closed'
    )
);


-- ============================================================
-- Seed standard budget categories
-- ============================================================
--
-- We intentionally do NOT automatically create categories for
-- existing projects here.
--
-- Categories will be created through the application so that
-- company/project ownership and audit information are preserved.
--


-- ============================================================
-- Updated-at helper
-- ============================================================

CREATE OR REPLACE FUNCTION update_budget_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;


DROP TRIGGER IF EXISTS trg_budget_categories_updated_at
ON budget_categories;

CREATE TRIGGER trg_budget_categories_updated_at
BEFORE UPDATE ON budget_categories
FOR EACH ROW
EXECUTE FUNCTION update_budget_updated_at();


DROP TRIGGER IF EXISTS trg_budget_commitments_updated_at
ON budget_commitments;

CREATE TRIGGER trg_budget_commitments_updated_at
BEFORE UPDATE ON budget_commitments
FOR EACH ROW
EXECUTE FUNCTION update_budget_updated_at();
