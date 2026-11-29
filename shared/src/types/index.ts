export type DocumentCategory = 
  | 'resume' 
  | 'student_id' 
  | 'transcript' 
  | 'income_certificate' 
  | 'address_proof' 
  | 'other';

export type ConsentRequestStatus = 'pending' | 'granted' | 'denied' | 'cancelled';

export type ConsentStatus = 'active' | 'revoked' | 'expired';

export type RequirementType = 'profile_field' | 'document_category';

export type AccessEventType =
  | 'consent_requested'
  | 'consent_granted'
  | 'consent_denied'
  | 'retrieval_attempted'
  | 'retrieval_allowed'
  | 'retrieval_denied'
  | 'consent_revoked'
  | 'consent_expired'
  | 'recipient_deletion_confirmed'
  | 'recipient_deletion_failed';

export type AccessOutcome = 'success' | 'failure' | 'allowed' | 'denied';

export interface UserProfile {
  id: string; // matches user UUID
  full_name: string;
  date_of_birth?: string | null;
  email: string;
  phone: string;
  address_line?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  institution?: string | null;
  degree?: string | null;
  branch?: string | null;
  semester?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface VaultDocument {
  id: string;
  owner_id: string;
  category: DocumentCategory;
  display_name: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  storage_key: string;
  created_at: string;
  updated_at: string;
}

export interface ApplicationRequirement {
  id: string;
  application_id: string;
  requirement_type: RequirementType;
  requirement_key: string;
  required: boolean;
}

export interface DemoApplication {
  id: string;
  slug: string;
  name: string;
  description: string;
  recipient_label: string;
  purpose: string;
  enabled: boolean;
  created_at: string;
  requirements?: ApplicationRequirement[];
}

export interface ConsentRequest {
  id: string;
  owner_id: string;
  application_id: string;
  recipient_id: string;
  purpose: string;
  status: ConsentRequestStatus;
  callback_url?: string | null;
  created_at: string;
  updated_at: string;
  requested_fields: string[];
  requested_document_categories: string[];
  application?: DemoApplication;
}

export type RecipientDeletionStatus = 'none' | 'pending' | 'confirmed' | 'failed';

export interface ConsentRecord {
  id: string;
  owner_id: string;
  application_id: string;
  recipient_id: string;
  consent_request_id: string;
  purpose: string;
  status: ConsentStatus;
  granted_at: string;
  expires_at?: string | null;
  revoked_at?: string | null;
  created_at: string;
  updated_at: string;
  granted_fields: string[];
  granted_document_ids: string[];
  application?: DemoApplication;
  recipient_deletion_status?: RecipientDeletionStatus;
  deletion_requested_at?: string | null;
  deletion_confirmed_at?: string | null;
  deletion_attempts?: number;
  deletion_last_error?: string | null;
}

export interface AccessLogEntry {
  id: string;
  owner_id: string;
  recipient_id: string;
  application_id?: string | null;
  consent_id?: string | null;
  event_type: AccessEventType;
  resource_type?: string | null;
  resource_id?: string | null;
  outcome: AccessOutcome;
  reason?: string | null;
  created_at: string;
}

export interface ApplicationReadiness {
  application_id: string;
  is_ready: boolean;
  score: number; // percentage 0-100
  missing_profile_fields: string[];
  provided_profile_fields: string[];
  missing_document_categories: string[];
  provided_document_categories: string[];
}

// ==========================================
// Recipient (Scholarship Portal) Types
// ==========================================

export type ScholarshipApplicationStatus = 
  | 'draft' 
  | 'submitted' 
  | 'under_review' 
  | 'approved' 
  | 'rejected' 
  | 'consent_revoked_invalidated';

export interface ScholarshipApplication {
  id: string;
  applicant_reference: string;
  scholarship_name: string;
  consent_id?: string | null;
  application_status: ScholarshipApplicationStatus;
  created_at: string;
  updated_at: string;
}

export interface ReceivedIdentityData {
  id: string;
  application_id: string;
  consent_id: string;
  recipient_id: string;
  field_name: string;
  field_value: string;
  received_at: string;
}

export interface ReceivedDocument {
  id: string;
  application_id: string;
  consent_id: string;
  vault_document_id: string;
  document_reference: string;
  document_name: string;
  document_category: DocumentCategory;
  storage_path: string;
  mime_type: string;
  file_size: number;
  received_at: string;
}

export interface RevocationEventRecord {
  id: string;
  consent_id: string;
  event_id: string;
  event_type: string;
  status: 'processed' | 'failed' | 'ignored';
  processed_at: string;
  details?: any;
}

export interface RecipientAccessLog {
  id: string;
  application_id?: string | null;
  consent_id?: string | null;
  action: string;
  status: string;
  timestamp: string;
  ip_address?: string | null;
  details?: any;
}

export interface RevocationWebhookPayload {
  event_id: string;
  event_type: 'consent_revoked';
  consent_id: string;
  owner_id: string;
  recipient_id: string;
  timestamp: string;
}

export interface RevocationWebhookResponse {
  success: boolean;
  event_id: string;
  purged: {
    identity_fields: number;
    documents: number;
    storage_files: number;
    applications_invalidated: number;
  };
  processed_at: string;
}
