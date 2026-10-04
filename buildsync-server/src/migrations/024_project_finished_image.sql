ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS finished_image_key TEXT,
  ADD COLUMN IF NOT EXISTS finished_image_name TEXT,
  ADD COLUMN IF NOT EXISTS finished_image_updated_at TIMESTAMPTZ;
