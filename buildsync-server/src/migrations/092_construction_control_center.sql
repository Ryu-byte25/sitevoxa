-- SiteVoxa Construction Control Center
-- Daily field control, commercial management, quality/safety, document control and auditability.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS cost_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  code VARCHAR(40) NOT NULL,
  name VARCHAR(180) NOT NULL,
  category VARCHAR(80),
  description TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, code)
);
CREATE INDEX IF NOT EXISTS idx_cost_codes_company ON cost_codes(company_id);

CREATE TABLE IF NOT EXISTS contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  contract_number VARCHAR(80) NOT NULL,
  title VARCHAR(220) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'draft',
  original_value NUMERIC(16,2) NOT NULL DEFAULT 0,
  approved_changes NUMERIC(16,2) NOT NULL DEFAULT 0,
  revised_value NUMERIC(16,2) NOT NULL DEFAULT 0,
  start_date DATE,
  end_date DATE,
  retention_percent NUMERIC(6,2) NOT NULL DEFAULT 0,
  notes TEXT,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, contract_number)
);
CREATE INDEX IF NOT EXISTS idx_contracts_company_project ON contracts(company_id, project_id);

CREATE TABLE IF NOT EXISTS change_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  contract_id UUID REFERENCES contracts(id) ON DELETE SET NULL,
  change_number VARCHAR(80) NOT NULL,
  title VARCHAR(220) NOT NULL,
  description TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'draft',
  amount NUMERIC(16,2) NOT NULL DEFAULT 0,
  schedule_days INTEGER NOT NULL DEFAULT 0,
  reason VARCHAR(120),
  requested_by UUID REFERENCES users(id) ON DELETE SET NULL,
  approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
  requested_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, change_number)
);
CREATE INDEX IF NOT EXISTS idx_change_orders_project ON change_orders(company_id, project_id, status);

CREATE TABLE IF NOT EXISTS rfis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  rfi_number VARCHAR(80) NOT NULL,
  subject VARCHAR(220) NOT NULL,
  question TEXT NOT NULL,
  answer TEXT,
  status VARCHAR(40) NOT NULL DEFAULT 'open',
  priority VARCHAR(20) NOT NULL DEFAULT 'normal',
  raised_by UUID REFERENCES users(id) ON DELETE SET NULL,
  assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
  due_date DATE,
  answered_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, rfi_number)
);
CREATE INDEX IF NOT EXISTS idx_rfis_project_status ON rfis(company_id, project_id, status);

CREATE TABLE IF NOT EXISTS submittals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  submittal_number VARCHAR(80) NOT NULL,
  title VARCHAR(220) NOT NULL,
  category VARCHAR(100),
  specification_section VARCHAR(80),
  manufacturer VARCHAR(180),
  status VARCHAR(40) NOT NULL DEFAULT 'submitted',
  submitted_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  due_date DATE,
  review_notes TEXT,
  attachment_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, submittal_number)
);
CREATE INDEX IF NOT EXISTS idx_submittals_project_status ON submittals(company_id, project_id, status);

CREATE TABLE IF NOT EXISTS drawings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  drawing_number VARCHAR(100) NOT NULL,
  title VARCHAR(220) NOT NULL,
  discipline VARCHAR(80),
  revision VARCHAR(40) NOT NULL DEFAULT 'A',
  revision_date DATE,
  status VARCHAR(30) NOT NULL DEFAULT 'current',
  supersedes_id UUID REFERENCES drawings(id) ON DELETE SET NULL,
  file_url TEXT,
  notes TEXT,
  uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, project_id, drawing_number, revision)
);
CREATE INDEX IF NOT EXISTS idx_drawings_project_current ON drawings(company_id, project_id, drawing_number, status);

CREATE TABLE IF NOT EXISTS inspections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  inspection_number VARCHAR(80) NOT NULL,
  title VARCHAR(220) NOT NULL,
  inspection_type VARCHAR(100),
  status VARCHAR(30) NOT NULL DEFAULT 'scheduled',
  scheduled_date DATE,
  completed_date DATE,
  inspector_id UUID REFERENCES users(id) ON DELETE SET NULL,
  result VARCHAR(30),
  checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, inspection_number)
);
CREATE INDEX IF NOT EXISTS idx_inspections_project_status ON inspections(company_id, project_id, status);

CREATE TABLE IF NOT EXISTS issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  issue_number VARCHAR(80) NOT NULL,
  title VARCHAR(220) NOT NULL,
  description TEXT,
  category VARCHAR(80),
  severity VARCHAR(20) NOT NULL DEFAULT 'medium',
  status VARCHAR(30) NOT NULL DEFAULT 'open',
  assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
  due_date DATE,
  resolved_at TIMESTAMPTZ,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, issue_number)
);
CREATE INDEX IF NOT EXISTS idx_issues_project_status ON issues(company_id, project_id, status);

CREATE TABLE IF NOT EXISTS punch_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  item_number VARCHAR(80) NOT NULL,
  title VARCHAR(220) NOT NULL,
  description TEXT,
  location VARCHAR(180),
  priority VARCHAR(20) NOT NULL DEFAULT 'normal',
  status VARCHAR(30) NOT NULL DEFAULT 'open',
  assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
  due_date DATE,
  completed_at TIMESTAMPTZ,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, item_number)
);
CREATE INDEX IF NOT EXISTS idx_punch_items_project_status ON punch_items(company_id, project_id, status);

CREATE TABLE IF NOT EXISTS safety_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  incident_number VARCHAR(80) NOT NULL,
  incident_date DATE NOT NULL DEFAULT CURRENT_DATE,
  title VARCHAR(220) NOT NULL,
  description TEXT,
  severity VARCHAR(30) NOT NULL DEFAULT 'minor',
  injury_reported BOOLEAN NOT NULL DEFAULT FALSE,
  lost_time BOOLEAN NOT NULL DEFAULT FALSE,
  location VARCHAR(180),
  reported_by UUID REFERENCES users(id) ON DELETE SET NULL,
  corrective_action TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'open',
  closed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, incident_number)
);
CREATE INDEX IF NOT EXISTS idx_safety_incidents_project ON safety_incidents(company_id, project_id, incident_date DESC);

CREATE TABLE IF NOT EXISTS meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  title VARCHAR(220) NOT NULL,
  meeting_date TIMESTAMPTZ NOT NULL,
  location VARCHAR(180),
  meeting_type VARCHAR(80),
  agenda TEXT,
  minutes TEXT,
  action_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_meetings_company_date ON meetings(company_id, meeting_date DESC);

CREATE TABLE IF NOT EXISTS schedule_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name VARCHAR(220) NOT NULL,
  activity_code VARCHAR(80),
  start_date DATE,
  end_date DATE,
  percent_complete NUMERIC(6,2) NOT NULL DEFAULT 0 CHECK (percent_complete BETWEEN 0 AND 100),
  status VARCHAR(30) NOT NULL DEFAULT 'not_started',
  predecessor_id UUID REFERENCES schedule_activities(id) ON DELETE SET NULL,
  responsible_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  cost_code_id UUID REFERENCES cost_codes(id) ON DELETE SET NULL,
  budget_amount NUMERIC(16,2) NOT NULL DEFAULT 0,
  actual_amount NUMERIC(16,2) NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_schedule_project_dates ON schedule_activities(company_id, project_id, start_date, end_date);

CREATE TABLE IF NOT EXISTS material_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  inventory_item_id UUID REFERENCES inventory_items(id) ON DELETE CASCADE,
  transaction_type VARCHAR(30) NOT NULL,
  quantity NUMERIC(14,3) NOT NULL,
  reference_type VARCHAR(50),
  reference_id UUID,
  notes TEXT,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_material_transactions_item ON material_transactions(company_id, inventory_item_id, created_at DESC);

CREATE TABLE IF NOT EXISTS approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  resource_type VARCHAR(80) NOT NULL,
  resource_id UUID NOT NULL,
  action VARCHAR(30) NOT NULL DEFAULT 'approval',
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  requested_by UUID REFERENCES users(id) ON DELETE SET NULL,
  decided_by UUID REFERENCES users(id) ON DELETE SET NULL,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  decided_at TIMESTAMPTZ,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_approvals_company_status ON approvals(company_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  action VARCHAR(40) NOT NULL,
  resource_type VARCHAR(80) NOT NULL,
  resource_id UUID,
  before_data JSONB,
  after_data JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_company_time ON audit_logs(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON audit_logs(company_id, resource_type, resource_id);

CREATE OR REPLACE FUNCTION sitevoxa_touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'cost_codes','contracts','change_orders','rfis','submittals','drawings',
    'inspections','issues','punch_items','safety_incidents','meetings',
    'schedule_activities','approvals','audit_logs'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I_touch_updated_at ON %I', t, t);
    IF t <> 'audit_logs' THEN
      EXECUTE format('CREATE TRIGGER %I_touch_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION sitevoxa_touch_updated_at()', t, t);
    END IF;
  END LOOP;
END $$;
