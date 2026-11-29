-- Migration 001: Independent Recipient Schema
-- FS-PS04 Scholarship Application Portal Database

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Scholarship Applications
CREATE TABLE IF NOT EXISTS scholarship_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    applicant_reference TEXT NOT NULL UNIQUE,
    scholarship_name TEXT NOT NULL,+
    consent_id UUID,
    application_status TEXT NOT NULL 
        CHECK (application_status IN ('draft', 'submitted', 'under_review', 'approved', 'rejected', 'consent_revoked_invalidated')) 
        DEFAULT 'draft',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_scholarship_app_consent ON scholarship_applications(consent_id);
CREATE INDEX IF NOT EXISTS idx_scholarship_app_status ON scholarship_applications(application_status);

-- 2. Received Identity Data (strictly scoped to active consent)
CREATE TABLE IF NOT EXISTS received_identity_data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID NOT NULL REFERENCES scholarship_applications(id) ON DELETE CASCADE,
    consent_id UUID NOT NULL,
    recipient_id TEXT NOT NULL,
    field_name TEXT NOT NULL,
    field_value TEXT NOT NULL,
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_received_identity UNIQUE (application_id, field_name)
);
CREATE INDEX IF NOT EXISTS idx_rec_identity_consent ON received_identity_data(consent_id);

-- 3. Received Documents (stored in recipient's private bucket)
CREATE TABLE IF NOT EXISTS received_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID NOT NULL REFERENCES scholarship_applications(id) ON DELETE CASCADE,
    consent_id UUID NOT NULL,
    vault_document_id UUID NOT NULL,
    document_reference TEXT NOT NULL,
    document_name TEXT NOT NULL,
    document_category TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_rec_docs_consent ON received_documents(consent_id);

-- 4. Revocation Events (immutable recipient audit log)
CREATE TABLE IF NOT EXISTS revocation_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    consent_id UUID NOT NULL,
    event_id TEXT NOT NULL UNIQUE,
    event_type TEXT NOT NULL DEFAULT 'consent_revoked',
    status TEXT NOT NULL CHECK (status IN ('processed', 'failed', 'ignored')) DEFAULT 'processed',
    processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    details JSONB
);
CREATE INDEX IF NOT EXISTS idx_rev_events_consent ON revocation_events(consent_id);

-- 5. Recipient Access Logs
CREATE TABLE IF NOT EXISTS recipient_access_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID,
    consent_id UUID,
    action TEXT NOT NULL,
    status TEXT NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ip_address TEXT,
    details JSONB
);
CREATE INDEX IF NOT EXISTS idx_recipient_access_logs_consent ON recipient_access_logs(consent_id);
