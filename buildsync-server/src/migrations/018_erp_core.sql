-- SiteVoxa ERP Core: operations, procurement, inventory, assets, workforce, finance and CRM
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name VARCHAR(180) NOT NULL, contact_name VARCHAR(160), email VARCHAR(255), phone VARCHAR(60), address TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'active', notes TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_suppliers_company ON suppliers(company_id);

CREATE TABLE IF NOT EXISTS purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL, supplier_id UUID REFERENCES suppliers(id) ON DELETE SET NULL,
  po_number VARCHAR(80) NOT NULL, status VARCHAR(30) NOT NULL DEFAULT 'draft', order_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expected_date DATE, subtotal NUMERIC(14,2) NOT NULL DEFAULT 0, tax NUMERIC(14,2) NOT NULL DEFAULT 0,
  total NUMERIC(14,2) NOT NULL DEFAULT 0, notes TEXT, created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(company_id, po_number)
);
CREATE INDEX IF NOT EXISTS idx_po_company ON purchase_orders(company_id);

CREATE TABLE IF NOT EXISTS inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name VARCHAR(180) NOT NULL, sku VARCHAR(80), unit VARCHAR(40) NOT NULL DEFAULT 'unit', quantity NUMERIC(14,3) NOT NULL DEFAULT 0,
  reorder_level NUMERIC(14,3) NOT NULL DEFAULT 0, unit_cost NUMERIC(14,2) NOT NULL DEFAULT 0, location VARCHAR(180),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(company_id, sku)
);
CREATE INDEX IF NOT EXISTS idx_inventory_company ON inventory_items(company_id);

CREATE TABLE IF NOT EXISTS equipment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL, name VARCHAR(180) NOT NULL, asset_code VARCHAR(80), category VARCHAR(100),
  status VARCHAR(30) NOT NULL DEFAULT 'available', operator_name VARCHAR(160), next_maintenance_date DATE,
  hourly_cost NUMERIC(14,2) NOT NULL DEFAULT 0, notes TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, asset_code)
);
CREATE INDEX IF NOT EXISTS idx_equipment_company ON equipment(company_id);

CREATE TABLE IF NOT EXISTS daily_site_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE, report_date DATE NOT NULL DEFAULT CURRENT_DATE,
  weather VARCHAR(100), workforce_count INTEGER NOT NULL DEFAULT 0, work_completed TEXT, materials_delivered TEXT,
  equipment_used TEXT, delays_issues TEXT, safety_notes TEXT, notes TEXT, created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(project_id, report_date)
);
CREATE INDEX IF NOT EXISTS idx_daily_reports_company ON daily_site_reports(company_id);

CREATE TABLE IF NOT EXISTS timesheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  worker_id UUID REFERENCES workers(id) ON DELETE SET NULL, project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  work_date DATE NOT NULL DEFAULT CURRENT_DATE, hours NUMERIC(6,2) NOT NULL DEFAULT 0, overtime_hours NUMERIC(6,2) NOT NULL DEFAULT 0,
  hourly_rate NUMERIC(14,2) NOT NULL DEFAULT 0, status VARCHAR(30) NOT NULL DEFAULT 'pending', notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_timesheets_company ON timesheets(company_id);

CREATE TABLE IF NOT EXISTS finance_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL, client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  invoice_number VARCHAR(80) NOT NULL, type VARCHAR(20) NOT NULL DEFAULT 'receivable', status VARCHAR(30) NOT NULL DEFAULT 'draft',
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE, due_date DATE, amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  amount_paid NUMERIC(14,2) NOT NULL DEFAULT 0, notes TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, invoice_number)
);
CREATE INDEX IF NOT EXISTS idx_finance_invoices_company ON finance_invoices(company_id);

CREATE TABLE IF NOT EXISTS crm_opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name VARCHAR(180) NOT NULL, client_name VARCHAR(180), contact_email VARCHAR(255), stage VARCHAR(40) NOT NULL DEFAULT 'lead',
  estimated_value NUMERIC(14,2) NOT NULL DEFAULT 0, probability INTEGER NOT NULL DEFAULT 0 CHECK (probability BETWEEN 0 AND 100),
  expected_close_date DATE, notes TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_crm_company ON crm_opportunities(company_id);
