CREATE TABLE report_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL
        REFERENCES companies(id)
        ON DELETE CASCADE,

    project_id UUID
        REFERENCES projects(id)
        ON DELETE CASCADE,

    generated_by UUID NOT NULL
        REFERENCES users(id)
        ON DELETE RESTRICT,

    report_type VARCHAR(50) NOT NULL,

    title VARCHAR(255) NOT NULL,

    report_data JSONB NOT NULL DEFAULT '{}'::jsonb,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT report_snapshots_valid_type
        CHECK (
            report_type IN (
                'project_summary',
                'financial',
                'task_progress',
                'team',
                'activity',
                'custom'
            )
        )
);

CREATE INDEX idx_report_snapshots_company_id
    ON report_snapshots(company_id);

CREATE INDEX idx_report_snapshots_project_id
    ON report_snapshots(project_id);

CREATE INDEX idx_report_snapshots_generated_by
    ON report_snapshots(generated_by);

CREATE INDEX idx_report_snapshots_report_type
    ON report_snapshots(report_type);

CREATE INDEX idx_report_snapshots_created_at
    ON report_snapshots(created_at);