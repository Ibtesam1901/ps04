# Architecture Blueprint — FS-PS04 Unified Identity & Document Vault

## 1. Architectural Philosophy
The system implements a **Modular Monolith** designed for high security, clear boundaries, and auditability.
The platform acts as a neutral identity broker and consent guardian between the **Identity Owner** and **Simulated Third-Party Portals**.

## 2. Core Subsystems
1. **Frontend Client**:
   - Built with React, TypeScript, Vite, and Tailwind CSS.
   - Contains two distinct user experiences:
     - **Identity Owner Vault**: Protected experience for managing personal identity, documents, consents, applications, and audit logs.
     - **Third-Party Portal (Demo Recipient)**: Simulated external organization requesting and retrieving authorized data.
   - Uses a typed API client with no direct database or storage access.

2. **Backend API Service**:
   - Built with Node.js, Express, and TypeScript.
   - Centralizes all business authorization rules, validation, and consent verification.
   - Layers: Routes -> Controllers -> Services -> Repositories -> Storage/DB Adapters.

3. **Storage & Data Layer**:
   - Relational database schema with foreign keys, cascading deletes, unique constraints, and indexes.
   - Private document storage with opaque non-guessable storage keys.
   - Immutable access logs tracking every consent request, grant, denial, retrieval attempt, and revocation.

## 3. Data Flow & Security Boundaries
- **Ownership Verification**: Derived exclusively from verified JWT server-side.
- **Granular Scope Enforcement**: Each requested profile field and document must be explicitly consented to by the user. Third parties cannot retrieve fields not in `consent_fields` or documents not in `consent_documents`.
- **Immediate Revocation**: Upon revocation, the consent record is stamped with `revoked_at` and `status = 'revoked'`. Any subsequent API call by the third-party immediately returns HTTP 403 Forbidden.
