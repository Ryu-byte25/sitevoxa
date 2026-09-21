

CREATE TABLE project_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    project_id UUID NOT NULL
        REFERENCES projects(id)
        ON DELETE CASCADE,

    company_member_id UUID NOT NULL
        REFERENCES company_members(id)
        ON DELETE CASCADE,

    role VARCHAR(50) NOT NULL DEFAULT 'member'
        CHECK (
            role IN (
                'project_manager',
                'site_engineer',
                'worker',
                'client',
                'member'
            )
        ),

    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT project_members_unique_membership
        UNIQUE (project_id, company_member_id)
);

CREATE INDEX idx_project_members_project_id
    ON project_members(project_id);

CREATE INDEX idx_project_members_company_member_id
    ON project_members(company_member_id);

CREATE INDEX idx_project_members_role
    ON project_members(project_id, role);

CREATE OR REPLACE FUNCTION update_project_members_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER project_members_updated_at
BEFORE UPDATE ON project_members
FOR EACH ROW
EXECUTE FUNCTION update_project_members_updated_at();

COMMIT;
