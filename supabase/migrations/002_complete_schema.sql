-- FS-PS04: Complete Authoritative Relational DDL for Supabase PostgreSQL & Storage
-- Safe, non-destructive migration ensuring users, callback_url, storage bucket, and RLS

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users (Custom JWT + Bcrypt Authentication Persistence)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 2. Profiles
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    date_of_birth TEXT,
    email TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    address_line TEXT,
    city TEXT,
    state TEXT,
    postal_code TEXT,
    institution TEXT,
    degree TEXT,
    branch TEXT,
    semester TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

-- 3. Documents
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category TEXT NOT NULL CHECK (category IN ('resume', 'student_id', 'transcript', 'income_certificate', 'address_proof', 'other')),
    display_name TEXT NOT NULL,
    original_filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    storage_key TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_documents_owner ON documents(owner_id);
CREATE INDEX IF NOT EXISTS idx_documents_category ON documents(category);

-- 4. Applications Catalogue
CREATE TABLE IF NOT EXISTS applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    recipient_label TEXT NOT NULL,
    purpose TEXT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_applications_slug ON applications(slug);

-- 5. Application Requirements
CREATE TABLE IF NOT EXISTS application_requirements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    requirement_type TEXT NOT NULL CHECK (requirement_type IN ('profile_field', 'document_category')),
    requirement_key TEXT NOT NULL,
    required BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_app_requirement UNIQUE (application_id, requirement_type, requirement_key)
);
CREATE INDEX IF NOT EXISTS idx_app_req_app_id ON application_requirements(application_id);

-- 6. Consent Requests
CREATE TABLE IF NOT EXISTS consent_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    recipient_id TEXT NOT NULL,
    purpose TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'granted', 'denied', 'cancelled')) DEFAULT 'pending',
    callback_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- Ensure callback_url exists if table was previously created
ALTER TABLE consent_requests ADD COLUMN IF NOT EXISTS callback_url TEXT;

CREATE INDEX IF NOT EXISTS idx_consent_requests_owner ON consent_requests(owner_id);
CREATE INDEX IF NOT EXISTS idx_consent_requests_app ON consent_requests(application_id);
CREATE INDEX IF NOT EXISTS idx_consent_requests_status ON consent_requests(status);

-- 7. Consent Request Fields
CREATE TABLE IF NOT EXISTS consent_request_fields (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id UUID NOT NULL REFERENCES consent_requests(id) ON DELETE CASCADE,
    field_key TEXT NOT NULL,
    CONSTRAINT uq_request_field UNIQUE (request_id, field_key)
);
CREATE INDEX IF NOT EXISTS idx_crf_req_id ON consent_request_fields(request_id);

-- 8. Consent Request Documents
CREATE TABLE IF NOT EXISTS consent_request_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id UUID NOT NULL REFERENCES consent_requests(id) ON DELETE CASCADE,
    document_category TEXT NOT NULL,
    CONSTRAINT uq_request_document UNIQUE (request_id, document_category)
);
CREATE INDEX IF NOT EXISTS idx_crd_req_id ON consent_request_documents(request_id);

-- 9. Consents (Granted Records)
CREATE TABLE IF NOT EXISTS consents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    recipient_id TEXT NOT NULL,
    consent_request_id UUID NOT NULL REFERENCES consent_requests(id) ON DELETE CASCADE,
    purpose TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('active', 'revoked', 'expired')) DEFAULT 'active',
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_consents_owner ON consents(owner_id);
CREATE INDEX IF NOT EXISTS idx_consents_recipient ON consents(recipient_id);
CREATE INDEX IF NOT EXISTS idx_consents_status ON consents(status);
CREATE INDEX IF NOT EXISTS idx_consents_req_id ON consents(consent_request_id);

-- 10. Consent Granted Fields
CREATE TABLE IF NOT EXISTS consent_fields (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    consent_id UUID NOT NULL REFERENCES consents(id) ON DELETE CASCADE,
    field_key TEXT NOT NULL,
    CONSTRAINT uq_consent_field UNIQUE (consent_id, field_key)
);
CREATE INDEX IF NOT EXISTS idx_consent_fields_cid ON consent_fields(consent_id);

-- 11. Consent Granted Documents
CREATE TABLE IF NOT EXISTS consent_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    consent_id UUID NOT NULL REFERENCES consents(id) ON DELETE CASCADE,
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    CONSTRAINT uq_consent_doc UNIQUE (consent_id, document_id)
);
CREATE INDEX IF NOT EXISTS idx_consent_docs_cid ON consent_documents(consent_id);

-- 12. Access & Audit Logs
CREATE TABLE IF NOT EXISTS access_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_id TEXT NOT NULL,
    application_id UUID,
    consent_id UUID,
    event_type TEXT NOT NULL CHECK (event_type IN (
        'consent_requested',
        'consent_granted',
        'consent_denied',
        'retrieval_attempted',
        'retrieval_allowed',
        'retrieval_denied',
        'consent_revoked',
        'consent_expired'
    )),
    resource_type TEXT,
    resource_id TEXT,
    outcome TEXT NOT NULL CHECK (outcome IN ('success', 'failure', 'allowed', 'denied')),
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_access_logs_owner ON access_logs(owner_id);
CREATE INDEX IF NOT EXISTS idx_access_logs_consent ON access_logs(consent_id);
CREATE INDEX IF NOT EXISTS idx_access_logs_created ON access_logs(created_at DESC);

-- 13. Supabase Storage: Private Bucket for Vault Documents
-- Insert bucket only if it does not exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'vault-documents',
    'vault-documents',
    FALSE,
    10485760, -- 10MB
    ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/jpg']
)
ON CONFLICT (id) DO UPDATE SET
    public = FALSE,
    file_size_limit = 10485760;

-- 14. Row Level Security (RLS) Configuration
-- Enable RLS across all application tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_request_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_request_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE access_logs ENABLE ROW LEVEL SECURITY;

-- Service Role Key retains full bypass permission.
-- Direct PostgREST access via anon key is restricted to prevent password/document leakage.
DROP POLICY IF EXISTS "Public can view applications" ON applications;
CREATE POLICY "Public can view applications" ON applications FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can view requirements" ON application_requirements;
CREATE POLICY "Public can view requirements" ON application_requirements FOR SELECT USING (true);
