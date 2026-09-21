-- ============================================================================
-- SiteVoxa Clients Module
-- Migration: 012_clients_module
-- ============================================================================

CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    client_type VARCHAR(20) NOT NULL DEFAULT 'individual'
        CHECK (client_type IN ('individual', 'company')),
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    company_name VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    secondary_phone VARCHAR(50),
    address TEXT,
    city VARCHAR(120),
    state VARCHAR(120),
    country VARCHAR(120),
    registration_number VARCHAR(120),
    tax_id VARCHAR(120),
    industry VARCHAR(150),
    website VARCHAR(500),
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive', 'archived')),
    assigned_manager_id UUID REFERENCES users(id) ON DELETE SET NULL,
    portal_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT clients_identity_check CHECK (
        (client_type = 'company' AND COALESCE(NULLIF(TRIM(company_name), ''), '') <> '')
        OR
        (client_type = 'individual' AND COALESCE(NULLIF(TRIM(first_name), ''), '') <> '')
    )
);

CREATE INDEX IF NOT EXISTS idx_clients_company ON clients(company_id);
CREATE INDEX IF NOT EXISTS idx_clients_status ON clients(company_id, status);
CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(company_id, email);
CREATE INDEX IF NOT EXISTS idx_clients_assigned_manager ON clients(assigned_manager_id);

CREATE TABLE IF NOT EXISTS client_contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100),
    role_title VARCHAR(150),
    email VARCHAR(255),
    phone VARCHAR(50),
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_contacts_client ON client_contacts(client_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_client_primary_contact
    ON client_contacts(client_id) WHERE is_primary = TRUE;

CREATE TABLE IF NOT EXISTS client_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_notes_client ON client_notes(client_id, created_at DESC);

CREATE TABLE IF NOT EXISTS client_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
    amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method VARCHAR(50) NOT NULL DEFAULT 'bank_transfer',
    reference_number VARCHAR(120),
    notes TEXT,
    receipt_document_id UUID,
    recorded_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_payments_company ON client_payments(company_id);
CREATE INDEX IF NOT EXISTS idx_client_payments_client ON client_payments(client_id, payment_date DESC);
CREATE INDEX IF NOT EXISTS idx_client_payments_project ON client_payments(project_id);

CREATE TABLE IF NOT EXISTS client_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    file_name VARCHAR(255),
    document_type VARCHAR(80),
    description TEXT,
    file_size BIGINT,
    mime_type VARCHAR(150),
    storage_provider VARCHAR(50) NOT NULL DEFAULT 'cloudflare-r2',
    storage_key TEXT NOT NULL,
    uploaded_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_documents_client ON client_documents(client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_client_documents_company ON client_documents(company_id);

CREATE TABLE IF NOT EXISTS client_activity (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
    activity_type VARCHAR(60) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_activity_client ON client_activity(client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_client_activity_company ON client_activity(company_id, created_at DESC);

-- Existing projects already have client_id for the client portal user.
-- Keep that relationship intact and add a separate managed client record relation.
ALTER TABLE projects
    ADD COLUMN IF NOT EXISTS client_record_id UUID REFERENCES clients(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_projects_client_record ON projects(company_id, client_record_id);

CREATE OR REPLACE FUNCTION update_clients_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS clients_updated_at ON clients;
CREATE TRIGGER clients_updated_at
BEFORE UPDATE ON clients
FOR EACH ROW EXECUTE FUNCTION update_clients_updated_at();

CREATE OR REPLACE FUNCTION update_client_contacts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS client_contacts_updated_at ON client_contacts;
CREATE TRIGGER client_contacts_updated_at
BEFORE UPDATE ON client_contacts
FOR EACH ROW EXECUTE FUNCTION update_client_contacts_updated_at();

CREATE OR REPLACE FUNCTION update_client_notes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS client_notes_updated_at ON client_notes;
CREATE TRIGGER client_notes_updated_at
BEFORE UPDATE ON client_notes
FOR EACH ROW EXECUTE FUNCTION update_client_notes_updated_at();

CREATE OR REPLACE FUNCTION update_client_payments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS client_payments_updated_at ON client_payments;
CREATE TRIGGER client_payments_updated_at
BEFORE UPDATE ON client_payments
FOR EACH ROW EXECUTE FUNCTION update_client_payments_updated_at();

CREATE OR REPLACE FUNCTION update_client_documents_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS client_documents_updated_at ON client_documents;
CREATE TRIGGER client_documents_updated_at
BEFORE UPDATE ON client_documents
FOR EACH ROW EXECUTE FUNCTION update_client_documents_updated_at();
