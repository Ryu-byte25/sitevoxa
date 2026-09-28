-- SiteVoxa detailed project progress tracking

CREATE TABLE IF NOT EXISTS project_progress_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  company_id UUID NOT NULL
    REFERENCES companies(id)
    ON DELETE CASCADE,

  project_id UUID NOT NULL
    REFERENCES projects(id)
    ON DELETE CASCADE,

  created_by UUID
    REFERENCES users(id)
    ON DELETE SET NULL,

  actual_progress INTEGER NOT NULL
    CHECK (actual_progress BETWEEN 0 AND 100),

  planned_progress INTEGER
    CHECK (planned_progress BETWEEN 0 AND 100),

  note TEXT,

  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_progress_updates_project
ON project_progress_updates(
  company_id,
  project_id,
  recorded_at DESC
);


CREATE TABLE IF NOT EXISTS project_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  company_id UUID NOT NULL
    REFERENCES companies(id)
    ON DELETE CASCADE,

  project_id UUID NOT NULL
    REFERENCES projects(id)
    ON DELETE CASCADE,

  title VARCHAR(255) NOT NULL,

  description TEXT,

  target_date DATE,

  weight NUMERIC(5,2) NOT NULL DEFAULT 0
    CHECK (weight >= 0 AND weight <= 100),

  status VARCHAR(30) NOT NULL DEFAULT 'pending'
    CHECK (
      status IN (
        'pending',
        'in_progress',
        'completed',
        'blocked'
      )
    ),

  completed_at TIMESTAMPTZ,

  created_by UUID
    REFERENCES users(id)
    ON DELETE SET NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_milestones_project
ON project_milestones(
  company_id,
  project_id,
  target_date
);