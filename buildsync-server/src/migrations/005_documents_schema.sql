-- ============================================================
-- SiteVoxa Documents
-- Migration: documents schema + provider-independent storage
-- ============================================================

CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL
        REFERENCES companies(id)
        ON DELETE CASCADE,

    project_id UUID
        REFERENCES projects(id)
        ON DELETE CASCADE,

    uploaded_by UUID NOT NULL
        REFERENCES users(id)
        ON DELETE RESTRICT,

    name VARCHAR(255) NOT NULL,

    description TEXT,

    document_type VARCHAR(100) NOT NULL DEFAULT 'other',

    file_url TEXT,

    file_name VARCHAR(500),

    mime_type VARCHAR(255),

    file_size BIGINT
        CHECK (file_size IS NULL OR file_size >= 0),

    cloudinary_public_id TEXT,

    cloudinary_resource_type VARCHAR(100),

    storage_provider VARCHAR(50),

    storage_key TEXT,

    storage_url TEXT,

    storage_content_type VARCHAR(255),

    version INTEGER NOT NULL DEFAULT 1
        CHECK (version >= 1),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================
-- EXISTING DATABASE UPGRADES
-- ============================================================

ALTER TABLE documents
    ADD COLUMN IF NOT EXISTS storage_provider VARCHAR(50);

ALTER TABLE documents
    ADD COLUMN IF NOT EXISTS storage_key TEXT;

ALTER TABLE documents
    ADD COLUMN IF NOT EXISTS storage_url TEXT;

ALTER TABLE documents
    ADD COLUMN IF NOT EXISTS storage_content_type VARCHAR(255);


-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_documents_company_id
    ON documents(company_id);

CREATE INDEX IF NOT EXISTS idx_documents_project_id
    ON documents(project_id);

CREATE INDEX IF NOT EXISTS idx_documents_uploaded_by
    ON documents(uploaded_by);

CREATE INDEX IF NOT EXISTS idx_documents_document_type
    ON documents(company_id, document_type);

CREATE INDEX IF NOT EXISTS idx_documents_storage_key
    ON documents(storage_key)
    WHERE storage_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_documents_storage_provider
    ON documents(storage_provider);


-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION update_documents_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS documents_updated_at
ON documents;

CREATE TRIGGER documents_updated_at
BEFORE UPDATE ON documents
FOR EACH ROW
EXECUTE FUNCTION update_documents_updated_at();


-- ============================================================
-- COMMENTS
-- ============================================================

COMMENT ON COLUMN documents.storage_provider IS
    'Storage provider used for the document, e.g. r2.';

COMMENT ON COLUMN documents.storage_key IS
    'Private object key used to locate the document in the storage provider.';

COMMENT ON COLUMN documents.storage_url IS
    'Optional storage URL. Private documents should normally use temporary signed URLs instead.';

COMMENT ON COLUMN documents.storage_content_type IS
    'Content type stored with the document object.';