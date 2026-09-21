CREATE TABLE calendar_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL
        REFERENCES companies(id)
        ON DELETE CASCADE,

    project_id UUID
        REFERENCES projects(id)
        ON DELETE CASCADE,

    task_id UUID
        REFERENCES tasks(id)
        ON DELETE SET NULL,

    created_by UUID NOT NULL
        REFERENCES users(id)
        ON DELETE RESTRICT,

    title VARCHAR(255) NOT NULL,

    description TEXT,

    event_type VARCHAR(50) NOT NULL DEFAULT 'other',

    start_at TIMESTAMPTZ NOT NULL,

    end_at TIMESTAMPTZ,

    all_day BOOLEAN NOT NULL DEFAULT FALSE,

    location VARCHAR(255),

    status VARCHAR(50) NOT NULL DEFAULT 'scheduled',

    priority VARCHAR(20) NOT NULL DEFAULT 'normal',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT calendar_events_valid_time
        CHECK (
            end_at IS NULL
            OR end_at >= start_at
        ),

    CONSTRAINT calendar_events_valid_type
        CHECK (
            event_type IN (
                'meeting',
                'inspection',
                'deadline',
                'milestone',
                'site_visit',
                'delivery',
                'other'
            )
        ),

    CONSTRAINT calendar_events_valid_status
        CHECK (
            status IN (
                'scheduled',
                'completed',
                'cancelled'
            )
        ),

    CONSTRAINT calendar_events_valid_priority
        CHECK (
            priority IN (
                'low',
                'normal',
                'high',
                'urgent'
            )
        )
);

CREATE INDEX idx_calendar_events_company_id
    ON calendar_events(company_id);

CREATE INDEX idx_calendar_events_project_id
    ON calendar_events(project_id);

CREATE INDEX idx_calendar_events_task_id
    ON calendar_events(task_id);

CREATE INDEX idx_calendar_events_created_by
    ON calendar_events(created_by);

CREATE INDEX idx_calendar_events_start_at
    ON calendar_events(start_at);

CREATE INDEX idx_calendar_events_status
    ON calendar_events(status);