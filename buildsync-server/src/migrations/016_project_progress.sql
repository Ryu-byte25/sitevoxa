-- ============================================================
-- SiteVoxa Project Progress
-- Migration: 016_project_progress
-- ============================================================

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS progress INTEGER NOT NULL DEFAULT 0;

ALTER TABLE projects
DROP CONSTRAINT IF EXISTS projects_progress_check;

ALTER TABLE projects
ADD CONSTRAINT projects_progress_check
CHECK (progress >= 0 AND progress <= 100);
