-- Migration 003: Recipient Deletion Tracking and Retry Telemetry
-- FS-PS04 Unified Identity Vault

ALTER TABLE consents 
    ADD COLUMN IF NOT EXISTS recipient_deletion_status TEXT NOT NULL DEFAULT 'none' 
        CHECK (recipient_deletion_status IN ('none', 'pending', 'confirmed', 'failed')),
    ADD COLUMN IF NOT EXISTS deletion_requested_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS deletion_confirmed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS deletion_attempts INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS deletion_last_error TEXT;

CREATE INDEX IF NOT EXISTS idx_consents_deletion_status ON consents(recipient_deletion_status);
