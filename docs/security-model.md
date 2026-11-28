# Security Model & Threat Assessment — FS-PS04

## 1. Trust Principles
- **No Client Trust**: Never trust client-supplied owner IDs, document IDs, or scopes.
- **Backend Enforcement**: Authorization decisions must always occur on the backend API.
- **Least Privilege**: Third-party access is restricted exclusively to approved fields and document categories.
- **Private Storage**: Documents are stored outside public web roots with opaque UUID keys.

## 2. Threat Scenarios & Mitigations
| Threat | Mitigation |
|---|---|
| IDOR (Insecure Direct Object Reference) on documents | Document retrieval endpoints verify `owner_id == req.user.id` or check authorized active consent. |
| Forged Consent IDs | Third-party endpoint verifies consent matches recipient, owner, active status, unexpired timestamp, and approved scope. |
| Stale Access after Revocation | Revocation state is checked synchronously on every retrieval call without stale caching. |
| Arbitrary File Uploads | Server validates MIME type, magic bytes, and enforces file size limits (10MB max). |
| Cross-Tenant Profile Leaks | Profiles are indexed strictly by authenticated user UUID. |
