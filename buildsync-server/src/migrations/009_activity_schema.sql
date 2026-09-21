CREATE TABLE activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL
        REFERENCES companies(id)
        ON DELETE CASCADE,

    project_id UUID
        REFERENCES projects(id)
        ON DELETE CASCADE,

    actor_id UUID
        REFERENCES users(id)
        ON DELETE SET NULL,

    activity_type VARCHAR(50) NOT NULL,

    entity_type VARCHAR(50),

    entity_id UUID,

    title VARCHAR(255) NOT NULL,

    description TEXT,

    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT activity_logs_valid_type
        CHECK (
            activity_type IN (
                'created',
                'updated',
                'deleted',
                'assigned',
                'completed',
                'uploaded',
                'commented',
                'status_changed',
                'member_added',
                'member_removed',
                'expense_created',
                'expense_updated',
                'expense_deleted',
                'event_created',
                'event_updated',
                'event_deleted',
                'report_generated',
                'report_saved'
            )
        )
);

CREATE INDEX idx_activity_logs_company_id
    ON activity_logs(company_id);

CREATE INDEX idx_activity_logs_project_id
    ON activity_logs(project_id);

CREATE INDEX idx_activity_logs_actor_id
    ON activity_logs(actor_id);

CREATE INDEX idx_activity_logs_entity
    ON activity_logs(entity_type, entity_id);

CREATE INDEX idx_activity_logs_created_at
    ON activity_logs(created_at DESC);


    