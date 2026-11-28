# Database Schema Documentation — FS-PS04

## Entity Relationship Overview
The schema strictly follows the PRD specification with normalized tables for consent scopes:

- **`profiles`**: Stores user demographic, academic, and contact details keyed by user UUID.
- **`documents`**: Metadata for uploaded files in the private vault, linking `owner_id` to `storage_key`.
- **`applications`**: Registered demo applications (e.g. Scholarship, Internship) with `slug` and `purpose`.
- **`application_requirements`**: Granular profile fields and document categories required by an application.
- **`consent_requests`**: Requests initiated by third parties.
- **`consent_request_fields`**: Specific profile fields requested.
- **`consent_request_documents`**: Specific document categories requested.
- **`consents`**: Active, revoked, or expired consent grants.
- **`consent_fields`**: Exact profile fields granted by the user.
- **`consent_documents`**: Exact document IDs granted by the user.
- **`access_logs`**: Immutable audit records of all consent decisions and retrieval attempts.
