

CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL
        REFERENCES companies(id)
        ON DELETE CASCADE,

    name VARCHAR(255) NOT NULL,

    project_code VARCHAR(100),

    description TEXT,

    location VARCHAR(500),

    status VARCHAR(50) NOT NULL DEFAULT 'planning'
        CHECK (
            status IN (
                'planning',
                'active',
                'on_hold',
                'completed',
                'cancelled'
            )
        ),

    budget NUMERIC(15, 2)
        CHECK (budget >= 0),

    start_date DATE,

    expected_end_date DATE,

    actual_end_date DATE,

    created_by UUID NOT NULL
        REFERENCES users(id)
        ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT projects_company_code_unique
        UNIQUE (company_id, project_code),

    CONSTRAINT projects_dates_valid
        CHECK (
            expected_end_date IS NULL
            OR start_date IS NULL
            OR expected_end_date >= start_date
        ),

    CONSTRAINT projects_actual_end_valid
        CHECK (
            actual_end_date IS NULL
            OR start_date IS NULL
            OR actual_end_date >= start_date
        )
);

CREATE INDEX idx_projects_company_id
    ON projects(company_id);

CREATE INDEX idx_projects_status
    ON projects(company_id, status);

CREATE INDEX idx_projects_created_by
    ON projects(created_by);

CREATE INDEX idx_projects_start_date
    ON projects(company_id, start_date);

CREATE OR REPLACE FUNCTION update_projects_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER projects_updated_at
BEFORE UPDATE ON projects
FOR EACH ROW
EXECUTE FUNCTION update_projects_updated_at();

COMMIT;
