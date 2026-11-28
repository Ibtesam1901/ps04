# API Contract — FS-PS04 Unified Identity & Document Vault

All endpoints are prefixed with `/api`. All JSON request and response payloads use standard JSON structures.

## 1. Authentication
- `POST /api/auth/register` — Create a new synthetic user account and profile.
- `POST /api/auth/login` — Authenticate user and issue JWT access token.
- `GET /api/auth/me` — Verify authenticated session and return user identity.

## 2. Profile Management
- `GET /api/profile` — Retrieve authenticated user's profile.
- `PUT /api/profile` — Upsert profile data for authenticated user.

## 3. Document Vault
- `POST /api/documents` — Upload document (multipart/form-data) with category and display name.
- `GET /api/documents` — List all metadata for documents owned by authenticated user.
- `GET /api/documents/:id` — Controlled streaming download/view of owned document.
- `DELETE /api/documents/:id` — Delete document from storage and database.

## 4. Applications Catalogue & Autofill
- `GET /api/applications` — List all available demo applications.
- `GET /api/applications/:id` — Get application requirements and metadata.
- `GET /api/applications/:id/readiness` — Calculate user's readiness score and missing items.

## 5. Consent Requests & Review
- `POST /api/consent-requests` — Initiate a consent request for an application.
- `GET /api/consent-requests/:id` — View requested fields and documents.
- `POST /api/consent-requests/:id/grant` — Grant selected field and document scopes with optional expiry.
- `POST /api/consent-requests/:id/deny` — Deny the consent request.

## 6. Third-Party Retrieval (Simulated Client API)
- `GET /api/third-party/consents/:consentId/profile` — Retrieve authorized profile fields.
- `GET /api/third-party/consents/:consentId/documents/:documentId` — Retrieve authorized document stream.

## 7. Consent Management & Revocation
- `GET /api/consents` — List active, revoked, and expired consents for authenticated user.
- `POST /api/consents/:id/revoke` — Immediately revoke active consent.

## 8. Audit & Activity
- `GET /api/activity` — Timeline of all consent, retrieval, and revocation events.
