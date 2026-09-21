-- ============================================================
-- SiteVoxa Project Assignment Fields
-- Migration: 017_project_assignment_fields
-- ============================================================

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS manager_id UUID
    REFERENCES users(id)
    ON DELETE SET NULL;

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS manager_name VARCHAR(255);

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS client_id UUID
    REFERENCES users(id)
    ON DELETE SET NULL;

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS client_name VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_projects_manager_id
    ON projects(manager_id);

CREATE INDEX IF NOT EXISTS idx_projects_client_id
    ON projects(client_id);
