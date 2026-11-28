# FS-PS04 --- Unified Digital Identity & Document Vault

## Product Requirements Document (PRD) and 24-Hour Implementation Plan

**Project type:** 24-hour hackathon MVP\
**Primary deliverable:** Responsive web application with a user-facing
Identity Vault and a simulated third-party application portal\
**Product principle:** Reuse identity data while giving the user
granular, auditable control over what is disclosed.

------------------------------------------------------------------------

# 1. Product Overview

## 1.1 Problem

People repeatedly enter the same identity, contact and education details
and upload the same documents across applications. Documents are
scattered across devices and storage services, and users have limited
visibility into what information they share or control over subsequent
access.

## 1.2 Solution

Create a web-based Unified Digital Identity & Document Vault where a
user can: - Store a reusable identity profile. - Upload and organize
documents in private storage. - Apply to demo opportunities using
profile autofill. - Review requests from a simulated third-party
application. - Approve only selected profile fields and documents. -
Allow an authorized third-party demo portal to retrieve approved data
through a backend API. - View sharing and access activity. - Revoke
future access through the platform.

## 1.3 Product scope and important boundary

This is a hackathon demonstration, not a government identity provider or
production-grade digital identity infrastructure. Use synthetic
identities and dummy documents. No real Aadhaar, PAN, bank data or
sensitive real documents should be used in the demo.

Revocation stops subsequent access through the platform's authorization
mechanism. It cannot erase information a recipient already downloaded or
copied.

------------------------------------------------------------------------

# 2. Target Users and Roles

### Identity Owner

-   Creates and manages profile information.
-   Uploads, views and removes documents.
-   Reviews third-party requests.
-   Grants or denies consent.
-   Views and revokes active permissions.

### Demo Third-Party Application

-   Requests specific profile attributes and documents.
-   Receives access only after consent.
-   Retrieves authorized information through the backend.
-   Displays retrieved data in its application form.

### Platform

-   Stores profile/document metadata.
-   Enforces permission checks.
-   Issues and validates scoped access credentials.
-   Records consent and access events.

------------------------------------------------------------------------

# 3. User Stories

1.  As a user, I want to register and log in so that my information is
    separated from other users.
2.  As a user, I want to create and edit my identity profile so that I
    don't repeatedly enter the same information.
3.  As a user, I want to upload and categorize documents so that I can
    reuse them in applications.
4.  As a user, I want to see what a demo application requires before
    applying.
5.  As a user, I want sample application forms to be prefilled from my
    profile.
6.  As a user, I want to review exactly what a third party requests.
7.  As a user, I want to approve only selected fields and documents.
8.  As a user, I want to see the recipient, purpose, scope and status of
    each consent.
9.  As a user, I want to revoke an active permission.
10. As a third-party demo application, I want to retrieve data only when
    the user has granted valid consent.
11. As a user, I want a history of consent and access events.
12. As a user, I want to know which documents are missing for an
    application.

------------------------------------------------------------------------

# 4. Functional Requirements

## FR-01 Authentication (P0)

-   Registration, login and logout.
-   Protected routes.
-   Authenticated user identity enforced on server-side operations.
-   Never trust a user ID supplied by the client for access control.

## FR-02 Identity Profile (P0)

Profile fields for MVP: - Full name - Date of birth (optional in demo) -
Email - Phone - Address - City - State - PIN/postal code -
College/institution - Degree/course - Branch - Semester/year

Requirements: - Create, read and update profile. - Persist profile. -
Use profile fields in autofill. - Profile data must be scoped to
authenticated user.

## FR-03 Document Vault (P0)

Document categories: - Resume - Student ID - Marks card/transcript -
Income certificate - Address proof - Other

Requirements: - Upload document. - List/view metadata. - Download/open
own document. - Delete own document and associated metadata. - Store in
private storage. - Record owner, category, filename, MIME type, size,
upload timestamp and storage key. - Validate allowed file types and
size. - Do not expose public storage URLs. - MVP file types: PDF, PNG,
JPG/JPEG; configurable limit (e.g. 10 MB).

## FR-04 Demo Applications and Requirements (P0)

Provide at least two seeded sample applications: - Scholarship
Application - Internship Application

Each defines: - Description and recipient label. - Required profile
fields. - Required document categories. - Purpose of data request.

The application catalogue must be usable without real external
integrations.

## FR-05 Profile Autofill (P0)

-   Application form reads values from saved profile.
-   Fields are visibly marked as prefilled.
-   User can edit application-specific values without overwriting their
    profile unless explicitly choosing to save.
-   Show completeness/readiness.
-   Autofill must be demonstrated with a working form.

## FR-06 Third-Party Request Flow (P0)

The demo third-party portal initiates a request containing: -
Application/recipient ID. - Purpose. - Requested profile fields. -
Requested document categories or specific document IDs where
appropriate.

The request is persisted and associated with the authenticated
user/session in the demo flow.

## FR-07 Consent Review and Grant (P0)

Consent screen displays: - Recipient/application. - Purpose. - Requested
profile attributes. - Requested documents. - Optional expiry. - Approve
and deny actions.

User can select/deselect individual fields and documents. The granted
scope must be the user's final selections, not the third party's entire
request.

Store consent grant with: - Owner/user. - Recipient/application. -
Purpose. - Granted field scope. - Granted document scope. -
Created/granted timestamp. - Expiry if enabled. - Status.

## FR-08 Backend Authorization and Retrieval (P0)

The third-party demo portal retrieves data through server API endpoints,
not directly from the database or storage.

Every retrieval request must verify: - Valid authorization credential. -
Consent exists and belongs to the correct user and recipient. - Consent
is active and not revoked. - Consent has not expired. - Requested
attribute/document is included in granted scope. - Document belongs to
the consent owner. - User/session and recipient context match the
intended demo flow.

Return only the permitted data. Deny all other requests. Avoid exposing
raw storage keys or unrestricted storage URLs.

## FR-09 Consent Management and Revocation (P0)

-   List active, expired and revoked permissions.
-   Display recipient, purpose, granted scope and status.
-   Revoke active consent.
-   Revocation must immediately cause subsequent retrieval attempts
    through the API to fail.
-   Preserve the consent record and revocation event for audit history.

## FR-10 Audit and Activity History (P0)

Record events such as: - Consent request created. - Consent granted. -
Consent denied. - Data retrieval attempted. - Data retrieval allowed. -
Data retrieval denied. - Consent revoked. - Consent expired (if
implemented).

Audit event fields: - User/owner. - Recipient/application. - Consent ID
where relevant. - Event type. - Timestamp. - Resource identifier or
category (avoid unnecessarily logging sensitive document contents). -
Outcome and denial reason where relevant.

## FR-11 Missing Document Checklist (P1)

Compare an application's required document categories with the user's
uploaded documents: - Available. - Missing. - Readiness summary.

## FR-12 Consent Expiry (P1)

-   User can optionally set expiry for consent.
-   Server validates expiry at every retrieval.
-   Expired permission is denied even if its stored status has not yet
    been updated by a background process.

## FR-13 Document Preview (P1)

If time permits, preview supported image/PDF documents in a controlled
view. Never create public links as a shortcut.

------------------------------------------------------------------------

# 5. Non-Functional Requirements

## Security and privacy

-   Use synthetic/demo data.
-   Private document bucket.
-   Enforce authentication and authorization on server-side and storage
    policies.
-   Validate file type, size and upload permissions.
-   Avoid client-side-only consent enforcement.
-   No secrets in frontend code beyond intentionally public client
    configuration.
-   Do not log document contents or unnecessary personal information.
-   Protect against unauthorized cross-user document access.
-   Token/authorization scope must be minimal.
-   Revocation and expiry checks must occur on each retrieval.
-   Use secure, short-lived authorization credentials appropriate to the
    implementation.
-   Never claim downloaded data is remotely erased upon revocation.

## Usability

-   Responsive desktop-first UI with mobile support.
-   Clear states for pending, granted, denied, revoked and expired
    consent.
-   Confirm consent before sharing.
-   Confirm destructive actions such as document deletion and
    revocation.

## Reliability

-   Loading, empty, success and error states for all major flows.
-   Prevent duplicate requests and accidental double submission.
-   Useful validation messages.
-   Graceful handling of unsupported files and expired/revoked
    permissions.

------------------------------------------------------------------------

# 6. MVP Pages and UI

1.  **Authentication:** Sign up, sign in.
2.  **Dashboard:** Profile completion, document count, applications,
    active consents and recent activity.
3.  **My Profile:** Editable structured profile.
4.  **Document Vault:** Upload, category, metadata, preview/download and
    delete.
5.  **Application Catalogue:** Scholarship and internship demo
    applications, requirements/readiness.
6.  **Application Form:** Prefilled data, editable fields,
    review/continue.
7.  **Third-Party Demo Portal:** Application view that requests data
    from the vault.
8.  **Consent Review:** Recipient, purpose, field selection, document
    selection, expiry and grant/deny.
9.  **Sharing/Permissions:** Active and past consent, scope, status and
    revoke.
10. **Activity/Audit:** Timeline of consent and retrieval events.

------------------------------------------------------------------------

# 7. Suggested Demo Story

Use a synthetic persona and documents.

1.  User signs in.
2.  Completes their profile.
3.  Uploads a sample marks card and student ID.
4.  Opens the Scholarship demo application.
5.  Application form is prefilled.
6.  The third-party portal requests name, email, college and marks card.
7.  User reviews request and deselects a field or document to
    demonstrate granular consent.
8.  User grants permission.
9.  Third-party portal retrieves the approved profile data and document
    through backend authorization.
10. Activity log records the successful access.
11. User revokes permission.
12. Third-party portal tries retrieving the same document again.
13. API rejects the request and the portal displays access denied.
14. Show missing document checklist if relevant.

The revocation denial is a key proof that consent enforcement is
functional.

------------------------------------------------------------------------

# 8. Proposed Technical Stack

-   Frontend: React + TypeScript + Vite.
-   UI: Tailwind CSS; use a consistent component system if already
    available in the project.
-   Backend: Node.js + Express + TypeScript.
-   Database: Supabase PostgreSQL.
-   Authentication: Supabase Auth.
-   Document storage: Supabase Storage, private bucket.
-   Server-side authorization: Express API validates consent and
    retrieval scopes.
-   Demo third party: Separate route/section within the same web
    application, behaving as a distinct client.
-   Deployment: Choose a deployment method only if time allows;
    prioritize locally runnable demo and setup instructions.

Do not add blockchain, DID infrastructure, zero-knowledge proof
implementations, OCR or real external portal integrations to the P0
scope.

------------------------------------------------------------------------

# 9. Suggested Data Model

Implement migrations/schema for the following logical entities. Adjust
naming to fit chosen framework, but preserve relationships and access
control.

## profiles

-   id (matches authenticated user ID)
-   full_name
-   date_of_birth (optional)
-   email
-   phone
-   address
-   city
-   state
-   postal_code
-   institution
-   degree
-   branch
-   semester
-   created_at
-   updated_at

## documents

-   id
-   owner_id
-   display_name
-   original_filename
-   category
-   mime_type
-   file_size
-   storage_key
-   created_at
-   updated_at

## applications

-   id
-   slug
-   name
-   description
-   recipient_label
-   purpose
-   enabled
-   created_at

## application_requirements

-   id
-   application_id
-   requirement_type (profile_field or document_category)
-   requirement_key
-   required

## consent_requests

-   id
-   owner_id
-   application_id
-   purpose
-   requested_fields (or normalized child records)
-   requested_document_ids/categories (or normalized child records)
-   status (pending, granted, denied, cancelled)
-   created_at

## consents

-   id
-   owner_id
-   application_id
-   consent_request_id
-   purpose
-   status (active, revoked, expired)
-   granted_at
-   expires_at (nullable)
-   revoked_at (nullable)
-   created_at

## consent_fields

-   id
-   consent_id
-   field_key

## consent_documents

-   id
-   consent_id
-   document_id

## access_logs

-   id
-   owner_id
-   application_id
-   consent_id (nullable)
-   event_type
-   resource_type
-   resource_id (nullable)
-   outcome
-   reason (nullable)
-   created_at

Use foreign keys, indexes and suitable constraints. Avoid storing
duplicate sensitive content in logs.

------------------------------------------------------------------------

# 10. API Design (Suggested)

Routes may vary, but equivalent behavior is required.

## Profile

-   `GET /api/profile`
-   `PUT /api/profile`

## Documents

-   `POST /api/documents` --- upload
-   `GET /api/documents` --- list own metadata
-   `GET /api/documents/:id` --- controlled view/download
-   `DELETE /api/documents/:id`

## Applications

-   `GET /api/applications`
-   `GET /api/applications/:id`
-   `GET /api/applications/:id/readiness`

## Consent request

-   `POST /api/consent-requests` --- create request in demo flow
-   `GET /api/consent-requests/:id`
-   `POST /api/consent-requests/:id/deny`
-   `POST /api/consent-requests/:id/grant` --- selected scope, optional
    expiry

## Third-party retrieval

-   `GET /api/third-party/consents/:consentId/profile`
-   `GET /api/third-party/consents/:consentId/documents/:documentId`

Third-party retrieval routes must validate recipient context, active
consent, expiry and scope. Do not treat possession of a consent ID alone
as authorization. Use an appropriately authenticated demo
recipient/client and scoped credential.

## Consent management

-   `GET /api/consents`
-   `POST /api/consents/:id/revoke`

## Activity

-   `GET /api/activity`

The implementation should document how the simulated third-party client
authenticates and how the user's consent is linked to its request.

------------------------------------------------------------------------

# 11. 24-Hour Implementation Plan

## Phase 0 --- Setup and decisions (Hour 0--1)

-   Read this PRD completely.
-   Inspect existing project/repository before changing files.
-   Confirm runtime, package manager and environment.
-   Establish project structure.
-   Configure frontend/backend/database connection.
-   Define shared types and schema.
-   Seed application catalogue.
-   Commit a clean baseline.

**Exit criterion:** App boots, backend responds, database connection
works.

## Phase 1 --- Authentication and profile (Hour 1--4)

-   Auth screens and auth flow.
-   Protected routes.
-   Profile schema and migration.
-   Profile editor.
-   Profile retrieval/update API.
-   Ownership policies.

**Exit criterion:** User can log in and persist profile data.

## Phase 2 --- Document vault (Hour 4--7)

-   Private storage bucket.
-   Upload validation.
-   Document metadata schema.
-   Upload/list/view/delete UI and API.
-   Storage access policies.
-   Empty/loading/error states.

**Exit criterion:** User can upload, list and access their own files;
cross-user access is denied.

## Phase 3 --- Application catalogue and autofill (Hour 7--9)

-   Seed scholarship and internship applications.
-   Define field/document requirements.
-   Catalogue UI.
-   Application readiness.
-   Prefilled application form.
-   Review and edit form data.

**Exit criterion:** User can open a sample application and see profile
values autofilled.

## Phase 4 --- Consent request and review (Hour 9--12)

-   Third-party portal UI.
-   Request creation.
-   Consent review page.
-   Field/document selection.
-   Denial flow.
-   Grant consent persistence.

**Exit criterion:** A request can be reviewed and approved with a
selected scope.

## Phase 5 --- Secure third-party retrieval (Hour 12--16)

-   Implement backend authorization.
-   Implement recipient/client authentication for the demo.
-   Implement profile retrieval endpoint.
-   Implement document retrieval endpoint.
-   Scope checks.
-   Consent expiry checks if enabled.
-   Access logs.
-   Denial paths and error states.

**Exit criterion:** Third-party client can retrieve only granted
data/documents and cannot access unapproved resources.

## Phase 6 --- Revocation and activity (Hour 16--18)

-   Consent list.
-   Status and scope display.
-   Revoke action.
-   Revocation API.
-   Audit/activity timeline.
-   Re-test retrieval after revocation.

**Exit criterion:** Revoked permission blocks subsequent requests.

## Phase 7 --- Stretch features (Hour 18--20)

Only if all P0 features work: - Missing document checklist. - Consent
expiry. - Document preview. - UX improvements.

**Exit criterion:** P0 features remain stable.

## Phase 8 --- Testing and polish (Hour 20--22)

Test: - Authenticated user ownership. - Upload validation. - Autofill
accuracy. - Grant and denial. - Partial field/document scope. -
Authorized retrieval. - Unapproved retrieval. - Revoked retrieval. -
Expired retrieval (if implemented). - Audit log. - Responsive layout. -
Empty/error states.

## Phase 9 --- Demo preparation (Hour 22--24)

-   Seed synthetic user and documents.
-   Reset/demo instructions.
-   Prepare a repeatable demo flow.
-   Write README.
-   Fix critical bugs only.
-   Avoid new features.

------------------------------------------------------------------------

# 12. Priority and Scope Control

## P0 --- Required

-   Authentication.
-   Profile.
-   Private document vault.
-   Sample applications.
-   Autofill.
-   Third-party request.
-   Consent selection.
-   Backend authorization.
-   Document/profile retrieval.
-   Revocation.
-   Audit/activity.

## P1 --- Stretch

-   Missing-document checklist.
-   Consent expiry.
-   Preview.
-   UX polish.

## P2 --- Explicitly out of scope

-   Real Aadhaar/DigiLocker integration.
-   Real government or scholarship APIs.
-   Chrome extension.
-   Blockchain.
-   DID/SSI protocol implementation.
-   Zero-knowledge proofs.
-   OCR/AI extraction.
-   Mobile native app.
-   Production deployment/security certification.

------------------------------------------------------------------------

# 13. Acceptance Criteria

The MVP is acceptable only when all of these are demonstrably working:

-   [ ] User can register/login/logout.
-   [ ] Profile persists and can be edited.
-   [ ] User can upload and manage documents.
-   [ ] Document storage is private.
-   [ ] Sample applications are available.
-   [ ] Sample form autofills profile data.
-   [ ] Third-party portal can initiate a request.
-   [ ] Consent review shows recipient and purpose.
-   [ ] User can select specific fields/documents.
-   [ ] User can grant and deny consent.
-   [ ] Third-party client can fetch approved fields.
-   [ ] Third-party client can fetch approved documents.
-   [ ] Backend rejects out-of-scope retrieval.
-   [ ] Backend rejects revoked consent.
-   [ ] Access and consent events are logged.
-   [ ] User can view and revoke permissions.
-   [ ] Cross-user access is prevented.
-   [ ] README explains setup, architecture and demo flow.

------------------------------------------------------------------------

# 14. Antigravity Implementation Instructions

Use this document as the authoritative specification.

1.  **Read the entire PRD before coding.**
2.  Inspect the existing workspace. Do not overwrite, restructure or
    delete existing code without understanding it.
3.  Create a concise implementation checklist and architecture plan from
    the requirements.
4.  Implement P0 features in the phase order above.
5.  Do not build stretch features before P0 acceptance criteria are met.
6.  Keep frontend, backend, shared types and migrations organized.
7.  Use synthetic/demo data only.
8.  Enforce consent on the backend; frontend controls are not security
    boundaries.
9.  Never expose a public document bucket or unrestricted document URLs.
10. Do not fake the core flow. The third-party portal must retrieve data
    from the backend, and revocation must cause a real authorization
    failure.
11. Run the application and test every acceptance criterion.
12. Fix errors before moving to polish.
13. Do not add unrelated features, speculative integrations or
    unnecessary dependencies.
14. If a requirement cannot be implemented, document the reason and the
    fallback clearly.
15. Preserve a working state after each phase and avoid large, untested
    rewrites.

------------------------------------------------------------------------

# 15. Final Demo Script

1.  Login with demo user.
2.  Show the profile.
3.  Show uploaded synthetic documents.
4.  Open Scholarship Application.
5.  Show autofilled fields and missing-document status.
6.  Switch to the Third-Party Portal.
7.  Request profile fields and marks card.
8.  Return to the vault consent screen.
9.  Approve only selected fields/documents.
10. Return to the third-party portal.
11. Fetch and display the approved data/document.
12. Show access log.
13. Revoke consent from the vault.
14. Attempt retrieval again.
15. Show the backend rejection.
16. Explain that revocation blocks future platform-mediated retrieval,
    not copies previously downloaded.

**Success demonstration:** The complete flow works without manually
bypassing the consent or authorization system.

# 16. Engineering Architecture Blueprint (Authoritative)

This section defines the implementation architecture. The agent must follow it unless the existing workspace or a genuine technical limitation requires a documented deviation.

## 16.1 Architectural style

Use a modular monolith for the hackathon MVP:

- One React frontend application.
- One Node.js/Express API service.
- Supabase Auth for identity authentication.
- Supabase PostgreSQL for persistent application data.
- Supabase Storage for private document objects.
- A single API authorization layer that enforces ownership, consent scope, recipient context, expiry and revocation.

Do not split into microservices. Do not introduce message brokers, distributed infrastructure or additional services unless a requirement cannot reasonably be fulfilled otherwise.

```mermaid
flowchart TD
    U[Identity Owner] --> FE[React Web Client]
    TP[Demo Third-Party Portal] --> FE
    FE -->|Authenticated requests| API[Express API]
    API --> AUTH[Supabase Auth: JWT verification]
    API --> DB[(Supabase PostgreSQL)]
    API --> ST[(Private Supabase Storage)]
    API --> LOG[Audit / Access Events]
    DB --> LOG
```

The third-party portal is a distinct frontend experience and a simulated client identity. It must use the API retrieval endpoints and must not access tables or storage directly. The simulation must be explicit in the UI and README; do not present it as a real external organization integration.

## 16.2 System boundaries and trust boundaries

### Trusted components (within the application's server-side authorization boundary)
- Express API, when correctly configured and running.
- Database operations executed through server-side authorization logic.
- Supabase Storage accessed through controlled server-side operations or strict storage policies.

### Untrusted inputs
- Every frontend request, including user IDs, document IDs, consent IDs, requested fields, recipient IDs and filenames.
- Third-party portal requests.
- Uploaded file contents and MIME declarations.
- Browser state and hidden UI controls.

### Trust rules
- Never trust client-supplied owner IDs; derive the owner from verified auth context.
- Never trust a consent ID as a bearer credential by itself.
- Never assume a hidden/disabled UI control enforces security.
- Never expose Supabase service-role credentials in the browser.
- Never use public storage URLs for identity documents.
- Treat every retrieval as a fresh authorization decision.

## 16.3 Application architecture layers

### Frontend layers
1. **App shell and routing:** route registration, layouts, route guards, error boundary.
2. **Feature pages:** profile, vault, applications, consent inbox, consent management, activity, demo recipient portal.
3. **Feature components:** forms, document cards, consent scope controls, tables, timelines, status indicators.
4. **Client services:** typed API functions; no direct SQL or storage authorization logic.
5. **State:** authenticated session and UI state; server data should be loaded through feature API/service functions. Avoid duplicating authoritative server state in unrelated components.
6. **Validation:** client validation for UX; server validation remains authoritative.

### Backend layers
1. **Routes:** HTTP routing and request/response contract.
2. **Middleware:** authentication, input validation, rate limiting where practical, request context, error handling.
3. **Controllers:** translate HTTP requests into service calls; keep business logic out of controllers.
4. **Services:** profile, document, application, consent, retrieval and audit business rules.
5. **Repositories/data access:** query and mutation operations with explicit ownership and predictable return types.
6. **Infrastructure adapters:** Supabase Auth verification, database client, storage operations.
7. **Shared validation/types:** common field keys, enums and API types, if a shared package is used.

## 16.4 Recommended repository hierarchy

Use this structure for a new workspace. If a repository already exists, map its structure to these responsibilities rather than blindly replacing it.

```text
unified-identity-vault/
├── README.md
├── .gitignore
├── .env.example
├── package.json                    # workspace root, scripts only
├── docs/
│   ├── architecture.md
│   ├── api-contract.md
│   ├── database-schema.md
│   ├── security-model.md
│   └── demo-guide.md
├── client/
│   ├── package.json
│   ├── index.html
│   └── src/
│       ├── app/
│       │   ├── App.tsx
│       │   ├── router.tsx
│       │   └── providers/
│       ├── layouts/
│       │   ├── AuthLayout.tsx
│       │   ├── DashboardLayout.tsx
│       │   └── ThirdPartyLayout.tsx
│       ├── pages/
│       │   ├── auth/
│       │   ├── dashboard/
│       │   ├── profile/
│       │   ├── vault/
│       │   ├── applications/
│       │   ├── consent/
│       │   ├── activity/
│       │   └── third-party/
│       ├── features/
│       │   ├── profile/
│       │   ├── documents/
│       │   ├── applications/
│       │   ├── consent/
│       │   ├── retrieval/
│       │   └── activity/
│       ├── components/
│       │   ├── ui/
│       │   ├── feedback/
│       │   └── navigation/
│       ├── services/
│       │   ├── apiClient.ts
│       │   ├── authService.ts
│       │   └── feature services...
│       ├── hooks/
│       ├── types/
│       ├── utils/
│       └── styles/
├── server/
│   ├── package.json
│   └── src/
│       ├── app.ts
│       ├── server.ts
│       ├── config/
│       ├── middleware/
│       │   ├── authenticate.ts
│       │   ├── validate.ts
│       │   ├── errorHandler.ts
│       │   └── requestContext.ts
│       ├── routes/
│       ├── controllers/
│       ├── services/
│       │   ├── profileService.ts
│       │   ├── documentService.ts
│       │   ├── applicationService.ts
│       │   ├── consentService.ts
│       │   ├── retrievalService.ts
│       │   └── auditService.ts
│       ├── repositories/
│       ├── adapters/
│       │   ├── supabaseAuth.ts
│       │   ├── supabaseDatabase.ts
│       │   └── supabaseStorage.ts
│       ├── validators/
│       ├── types/
│       └── utils/
├── shared/                          # optional shared types/validation
│   ├── package.json
│   └── src/
│       ├── types/
│       ├── constants/
│       └── validation/
└── supabase/
    ├── migrations/
    ├── seed.sql
    └── config.toml                  # only if needed
```

### Folder ownership rules
- `pages/`: route-level composition; pages should not contain substantial authorization logic.
- `features/`: feature-specific UI and state composition.
- `components/ui/`: reusable presentation primitives, not domain logic.
- `services/`: typed API calls; frontend services never bypass API authorization for sensitive retrieval.
- `controllers/`: request handling only.
- `services/` on backend: business rules and orchestration.
- `repositories/`: database access.
- `adapters/`: vendor-specific integrations, so Supabase-specific details are not spread throughout the domain.
- `validators/`: authoritative server input validation.
- `supabase/migrations/`: version-controlled database changes. Do not make undocumented manual schema edits.

## 16.5 Frontend route hierarchy

Suggested route map:

```text
/
├── /auth
│   ├── /login
│   └── /register
├── /app                                [authenticated]
│   ├── /dashboard
│   ├── /profile
│   ├── /vault
│   │   ├── /
│   │   └── /:documentId
│   ├── /applications
│   │   ├── /
│   │   └── /:applicationId
│   ├── /consent-requests
│   │   └── /:requestId
│   ├── /consents
│   │   └── /:consentId
│   └── /activity
└── /demo-recipient                       [demo mode/client]
    ├── /applications
    ├── /request/:requestId
    └── /authorized-data/:consentId
```

The exact routes may differ, but the user-facing Identity Vault and third-party portal must be clearly separate navigation contexts. Route guards improve UX only; API authorization is mandatory.

## 16.6 Database hierarchy and relational model

Use UUID primary keys and timestamps consistently. Add foreign keys, indexes and appropriate uniqueness/check constraints. Store consent scopes in normalized child tables rather than relying on opaque JSON when scope needs querying or enforcement.

### `profiles`
- `id` UUID primary key; must equal authenticated user ID
- `full_name`
- `date_of_birth` nullable
- `email`
- `phone`
- `address_line` nullable
- `city` nullable
- `state` nullable
- `postal_code` nullable
- `institution` nullable
- `degree` nullable
- `branch` nullable
- `semester` nullable
- `created_at`, `updated_at`

### `documents`
- `id` UUID primary key
- `owner_id` UUID foreign key
- `category` controlled enum or validated string
- `display_name`
- `original_filename` (not trusted as storage path)
- `mime_type`
- `file_size`
- `storage_key` unique and opaque
- `created_at`, `updated_at`

### `applications`
- `id` UUID primary key
- `slug` unique
- `name`
- `description`
- `recipient_label`
- `purpose`
- `enabled`
- `created_at`

### `application_requirements`
- `id` UUID primary key
- `application_id` foreign key
- `requirement_type` (`profile_field` or `document_category`)
- `requirement_key`
- `required`
- Unique constraint on application + type + key

### `consent_requests`
- `id` UUID primary key
- `owner_id` UUID foreign key
- `application_id` UUID foreign key
- `recipient_id`/client identifier (explicitly defined for demo)
- `purpose`
- `status` (`pending`, `granted`, `denied`, `cancelled`)
- `created_at`, `updated_at`

### `consent_request_fields`
- `id`
- `request_id`
- `field_key`
- unique request + field key

### `consent_request_documents`
- `id`
- `request_id`
- `document_id` or requested document category
- unique request + document/category

### `consents`
- `id` UUID primary key
- `owner_id` UUID foreign key
- `application_id` UUID foreign key
- `recipient_id`/client identifier
- `consent_request_id` UUID foreign key
- `purpose`
- `status` (`active`, `revoked`, `expired`)
- `granted_at`
- `expires_at` nullable
- `revoked_at` nullable
- `created_at`, `updated_at`

### `consent_fields`
- `id`
- `consent_id`
- `field_key`
- unique consent + field key

### `consent_documents`
- `id`
- `consent_id`
- `document_id`
- unique consent + document

### `access_logs`
- `id` UUID primary key
- `owner_id`
- `recipient_id`/client identifier
- `application_id` nullable
- `consent_id` nullable
- `event_type`
- `resource_type` nullable
- `resource_id` nullable
- `outcome` (`allowed`, `denied`, `success`, `failure`, as appropriate)
- `reason` nullable, sanitized
- `created_at`

Do not log file contents, signed URLs, tokens, secrets or unnecessarily detailed profile values. Use indexes for owner, consent status, consent expiry, request ID and access-log timeline queries.

## 16.7 Authorization and consent state model

### Request lifecycle

```mermaid
stateDiagram-v2
    [*] --> Pending
    Pending --> Granted: owner grants selected scope
    Pending --> Denied: owner denies
    Pending --> Cancelled: request cancelled
    Granted --> Revoked: owner revokes
    Granted --> Expired: expiry reached
    Denied --> [*]
    Cancelled --> [*]
    Revoked --> [*]
    Expired --> [*]
```

### Retrieval authorization decision

A retrieval is permitted only when every condition passes:
1. Recipient/client context is authenticated for the demo.
2. The request is associated with the intended recipient.
3. Consent exists and matches the recipient, owner and application context.
4. Consent status is active.
5. Consent has not expired (`expires_at` absent or greater than current server time).
6. The requested profile field is in the consent field scope, or the requested document is in consent document scope.
7. The requested document belongs to the consent owner.
8. No ownership, recipient, scope or status mismatch exists.
9. The request is recorded in audit/access logs.

If any check fails, deny the request. Do not silently fall back to broader access. Log the outcome using a sanitized reason.

## 16.8 Workflow diagrams

### A. Profile and vault workflow

```mermaid
flowchart TD
    A[User authenticates] --> B[Load profile]
    B --> C{Profile exists?}
    C -->|No| D[Create profile]
    C -->|Yes| E[Edit profile]
    D --> F[Save through API]
    E --> F
    F --> G[Persist in database]
    A --> H[Open vault]
    H --> I[Upload file]
    I --> J[Server validates file and owner]
    J --> K[Store in private bucket]
    K --> L[Persist metadata]
```

### B. Application autofill workflow

```mermaid
flowchart TD
    A[Open application catalogue] --> B[Select application]
    B --> C[API loads requirements]
    C --> D[API loads user profile]
    D --> E[Prefill form]
    E --> F[User edits application-specific values]
    F --> G[Review readiness]
```

Autofill is an application form convenience. It is not consent to share data with the recipient.

### C. Consent request/grant workflow

```mermaid
sequenceDiagram
    participant TP as Demo Recipient
    participant FE as Frontend
    participant API as Express API
    participant DB as Database
    participant U as Identity Owner
    TP->>FE: Initiate request with scope and purpose
    FE->>API: Create consent request
    API->>DB: Persist request + requested scope
    API-->>FE: Request ID and details
    FE->>U: Display review screen
    U->>FE: Select fields/documents and grant
    FE->>API: Submit selected scope
    API->>DB: Create consent and normalized scope
    API->>DB: Update request status
    API->>DB: Audit grant event
    API-->>FE: Grant confirmation
```

### D. Third-party retrieval workflow

```mermaid
sequenceDiagram
    participant TP as Demo Recipient
    participant API as Express API
    participant DB as Database
    participant ST as Private Storage
    TP->>API: Retrieve requested resource
    API->>DB: Load recipient, consent, scope, owner and status
    API->>API: Evaluate all authorization conditions
    alt Authorized
        API->>DB: Record allowed retrieval
        API->>DB: Load scoped resource metadata
        API->>ST: Fetch object (document request only)
        API-->>TP: Return only authorized resource
    else Denied
        API->>DB: Record denial and reason
        API-->>TP: 403/appropriate denial response
    end
```

### E. Revocation workflow

```mermaid
sequenceDiagram
    participant U as Identity Owner
    participant FE as Frontend
    participant API as Express API
    participant DB as Database
    U->>FE: Revoke consent
    FE->>API: Revoke request
    API->>DB: Verify owner and active consent
    API->>DB: Set revoked status + timestamp
    API->>DB: Record revocation event
    API-->>FE: Revocation confirmation
    TP->>API: Attempt subsequent retrieval
    API->>DB: Re-check status on this request
    API-->>TP: Deny retrieval
```

## 16.9 API contract and behavior

Implement versioning or a consistent prefix (e.g. `/api`) and a predictable JSON response/error structure. The exact response shape may be chosen by the agent, but it must be documented and consistently used.

### Authentication and profile
- `GET /api/profile`: return current authenticated user's profile.
- `PUT /api/profile`: validate and upsert profile for authenticated user.

### Documents
- `POST /api/documents`: validate, upload and create metadata.
- `GET /api/documents`: return metadata for authenticated owner only.
- `GET /api/documents/:id`: controlled document access/view, ownership enforced.
- `DELETE /api/documents/:id`: delete owned object and metadata; handle storage/database failures consistently.

### Applications
- `GET /api/applications`: catalogue.
- `GET /api/applications/:id`: application details and requirements.
- `GET /api/applications/:id/readiness`: readiness based on profile fields and document categories.

### Consent requests
- `POST /api/consent-requests`: create request for authenticated user and validated demo recipient/application.
- `GET /api/consent-requests/:id`: owner or authorized recipient context only.
- `POST /api/consent-requests/:id/deny`: owner denies request.
- `POST /api/consent-requests/:id/grant`: owner submits exact selected fields/documents and optional expiry.

### Third-party retrieval
- `GET /api/third-party/consents/:consentId/profile`: return only the profile fields in scope.
- `GET /api/third-party/consents/:consentId/documents/:documentId`: return only a scoped document.

### Consent management and activity
- `GET /api/consents`: authenticated owner’s consent list.
- `POST /api/consents/:id/revoke`: revoke owned active consent.
- `GET /api/activity`: owner-scoped activity history.

### Error contract
Use meaningful status codes and a stable error object (e.g. code, message, optional details). Avoid returning internal stack traces or secrets. Authorization failures should not leak whether unrelated users' documents or consents exist.

## 16.10 Storage and file handling

- Create one private bucket for MVP documents.
- Generate opaque storage keys; never use user-provided filenames as object paths.
- Validate file size and allowed extensions/MIME types server-side; do not rely only on the browser's file input.
- Where feasible, inspect actual file signatures (magic bytes) rather than trusting MIME alone.
- Normalize filenames for display only; never treat filenames as trusted paths.
- Store metadata separately from file contents.
- Access documents through owner-checked API operations or short-lived access mechanism created only after authorization.
- Do not cache sensitive retrieval responses unnecessarily.
- Deletion must account for both object storage and metadata. Document failure handling rather than pretending both systems are transactional.

## 16.11 Authentication and environment configuration

- Use Supabase Auth for registration, login, logout and session management.
- API verifies the Supabase access token on each authenticated request.
- The API derives owner ID from verified token subject.
- Frontend uses only public Supabase configuration required by the SDK.
- Server-only credentials stay in server environment variables.
- Add `.env.example` containing variable names and placeholder values only.
- Never commit `.env`, service-role keys, private tokens or credentials.
- Startup should validate required configuration and fail with a clear message.

Suggested variables (names may be adapted, values must never be committed):

```text
CLIENT: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_API_BASE_URL
SERVER: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY (only if justified and server-only), PORT, CORS_ORIGIN
```

If service-role access is used, limit it to server-side operations that require it and ensure every operation performs explicit authorization first. Prefer row-level policies and least privilege where feasible.

## 16.12 Security checklist and abuse cases

The agent must explicitly test and handle:
- User A cannot read/update User B's profile.
- User A cannot list, download or delete User B's documents.
- A recipient cannot fetch data from a consent issued to another recipient.
- A recipient cannot fetch data outside granted field scope.
- A recipient cannot fetch a document outside granted document scope.
- Consent IDs cannot be used to bypass recipient authentication/context.
- Revoked consent cannot be retrieved.
- Expired consent cannot be retrieved if expiry is implemented.
- A document ID alone is never sufficient to fetch a file.
- Forged owner IDs in payloads are ignored or rejected.
- Uploads with disallowed type/size are rejected.
- Invalid input cannot cause arbitrary storage paths or SQL behavior.
- Sensitive data, file contents and tokens are not emitted in logs.
- Rate limiting or throttling is considered for login, upload and retrieval endpoints, within hackathon feasibility.

## 16.13 Frontend interaction and visual states

Each major feature must include:
- Loading state.
- Empty state.
- Success state.
- Validation state.
- Error state with retry where appropriate.
- Responsive behavior.
- Keyboard accessible controls and labels.
- Confirmation for revocation and deletion.

Use a coherent design system with shared spacing, typography, color, surface, border, focus and status tokens. Avoid one-off visual styles that make pages inconsistent. Do not prioritize animation over working authorization flows.

## 16.14 Coding standards and agent behavior

- TypeScript throughout frontend and backend unless existing project constraints justify otherwise.
- Avoid `any`; use typed contracts.
- Keep functions focused and avoid giant components/controllers.
- No duplicate authorization logic with contradictory rules; centralize retrieval authorization in a service.
- Use validation schemas for request payloads.
- Keep database migrations and seed data versioned.
- No hard-coded mock retrieval result that bypasses the API.
- No fake success state when a request failed.
- No unrequested feature additions or dependency proliferation.
- Keep meaningful names, comments only when they clarify non-obvious behavior.
- Maintain a short `docs/architecture.md` and `docs/api-contract.md` as implementation evolves.
- After each phase, run the relevant checks and report files changed, commands run, results, known issues and next phase.

## 16.15 Testing strategy and quality gates

### Unit tests (where feasible)
- Consent scope evaluation.
- Active/revoked/expired consent evaluation.
- Document ownership checks.
- Profile field filtering.
- Application readiness calculation.
- Input validation.

### Integration tests
- Profile CRUD with auth.
- Upload and metadata persistence.
- Consent request/grant/deny.
- Scoped profile retrieval.
- Scoped document retrieval.
- Revocation and subsequent denial.
- Audit log events.

### Manual demo smoke test
1. Log in.
2. Save profile.
3. Upload a synthetic document.
4. Open sample application and verify autofill.
5. Create recipient request.
6. Grant partial scope.
7. Retrieve permitted fields and document.
8. Try unapproved field/document and confirm denial.
9. Revoke consent.
10. Retry retrieval and confirm denial.
11. Inspect activity timeline.

### Phase gate
Do not move to a phase's dependent work if its exit criterion fails. If a test is blocked, document the blocker and use a narrow fallback that does not weaken the security model.

## 16.16 Deployment and demo readiness

Deployment is optional unless required by hackathon judging. Local execution must be reliable first.

If deploying:
- Use separate client/server environment configuration.
- Restrict CORS to the intended frontend origin.
- Configure Supabase authentication redirect URLs correctly.
- Ensure storage remains private.
- Do not expose server secrets in deployment logs or frontend builds.
- Verify deployed revocation and retrieval checks, not just local behavior.

README must include:
- Project overview.
- Architecture diagram or architecture summary.
- Stack.
- Prerequisites.
- Installation commands.
- Environment setup.
- Database migration/seed instructions.
- Run commands for frontend and backend.
- Demo credentials or demo setup (synthetic only, no secrets committed).
- Full demo workflow.
- Security boundaries and known limitations.

## 16.17 Agent execution protocol (mandatory)

The coding agent must operate in this order:

### Step 1 — Workspace reconnaissance
- Inspect files, package manager, scripts, existing dependencies, git status and current app behavior.
- Do not delete or replace files during reconnaissance.
- Identify whether the workspace is empty, partially implemented or an existing repository.
- Report any conflicts between existing implementation and this specification.

### Step 2 — Plan and architecture mapping
- Produce a checklist mapping requirements to existing/new files.
- Confirm architecture, route hierarchy, database tables, API contracts and phase gates.
- Avoid unnecessary architecture changes after implementation begins.

### Step 3 — Foundation
- Configure workspace/scripts, env validation, shared types, app startup, API health endpoint and database connection.
- Create migrations and seed application records.
- Confirm both frontend and backend run.

### Step 4 — Implement by dependency order
- Authentication and profile.
- Vault and private storage.
- Application catalogue and autofill.
- Consent request and review.
- Secure retrieval.
- Revocation and audit/activity.
- P1 items only if P0 passes.

### Step 5 — Validate every phase
- Run lint/type checks/build/test commands available in the project.
- Execute relevant integration or manual tests.
- Do not mask failures or skip authorization checks to make the UI appear complete.

### Step 6 — Final audit
- Compare implementation against every P0 acceptance criterion.
- Check routes, persistence, error states, security and demo workflow.
- Fix critical bugs; do not begin a new feature spree.

### Step 7 — Handoff report
Provide:
- Implemented features.
- Architecture and folder hierarchy summary.
- Database migrations and seed instructions.
- Exact startup commands.
- Environment variables needed.
- Test commands and outcomes.
- Acceptance criteria checklist with pass/fail/block status.
- Known issues and honest limitations.
- Repeatable demo instructions.

## 16.18 Master prompt for Antigravity

> Act as a senior full-stack software engineer and pragmatic software architect with 14 years of experience designing, implementing, reviewing and shipping secure web applications. Read this entire Markdown specification before changing anything.
>
> This document is the authoritative product, architecture, workflow, database, API, security, scope and implementation plan. Do not reinterpret the product into a different project. Do not invent features. Do not reduce core flows to mock UI.
>
> First inspect the existing workspace, git state, project structure, tooling and code. Preserve existing work. If the workspace is already partially implemented, map the current structure to the architecture in this document and adapt carefully rather than blindly replacing it.
>
> Before coding, create a concise implementation checklist and map each requirement to files, components, routes, services, migrations and tests. Implement a modular monolith with React/TypeScript frontend, Node/Express/TypeScript API, Supabase Auth, PostgreSQL and private Supabase Storage, unless a documented existing-workspace constraint requires a deviation.
>
> Respect the defined separation of frontend layers, backend layers, API routes, services, repositories, adapters and migrations. Follow the database model, request/consent state model, retrieval authorization conditions and workflows. Treat all client inputs as untrusted. Derive owner IDs from verified authentication. Never expose service-role keys. Never make the document bucket public. Never use a consent ID alone as authorization. Enforce field/document scope, recipient context, active status, expiry and revocation on every retrieval request.
>
> Implement P0 in the defined phase order. After each phase, run checks and verify its exit criterion before continuing. Build loading, empty, validation, success and error states. Use synthetic data only. No real Aadhaar/PAN or other sensitive data. Do not add blockchain, OCR, AI extraction, real government integration, native mobile app, browser extension or other P2 scope.
>
> The simulated third-party portal must behave as a distinct client context, initiate requests, and retrieve only approved data via the backend API. Demonstrate partial consent, an unauthorized retrieval denial, and revocation followed by a genuine backend denial. Do not fake these outcomes.
>
> Keep code typed, modular, maintainable and straightforward. Avoid needless dependencies, giant files, duplicate business rules and unexplained rewrites. Keep migrations, seed data, README and architecture/API documentation synchronized with implementation.
>
> Do not claim a feature is complete until it has been implemented and tested. If blocked, document the issue and propose the smallest safe fallback without weakening security. At the end, provide a precise handoff report with architecture, changed files, setup/start commands, environment requirements, test results, acceptance checklist and known limitations.

---

# 17. Architecture Decision Record (ADR) Summary

| Decision | Choice | Reason | Rejected alternative |
|---|---|---|---|
| Application shape | Modular monolith | Fast to implement, easy to debug and sufficient for hackathon scope | Microservices |
| Client | React + TypeScript | Component-driven UI and strong typing | Native mobile app |
| API | Express + TypeScript | Clear server-side authorization boundary | Direct frontend-to-database-only architecture for consent retrieval |
| Auth | Supabase Auth | Managed authentication and JWT flow | Custom password/auth implementation |
| Database | Supabase PostgreSQL | Relational consent and scope model | NoSQL-only model |
| Document storage | Private Supabase Storage | Access control and separation of metadata/files | Public bucket or frontend static storage |
| Third-party demo | Simulated client context in same product | Demonstrates request, consent and API retrieval without real integration | Real external organization integration during hackathon |
| Consent enforcement | API-side checks on every retrieval | Revocation and granular scope must be real | Client-side visibility controls only |
| Scope representation | Normalized consent field/document records | Easier to validate, query and audit | Unstructured scope blobs only |
| Data | Synthetic | Avoid unnecessary sensitive-data risk | Real identity documents |

# 18. Definition of Done

The implementation is not done merely because screens exist. It is done when the P0 user flow is persistent, backend-enforced, repeatable and demonstrable; the core security negative tests pass; the repository can be run using documented instructions; and the agent's handoff report accurately identifies any incomplete or blocked requirement.
