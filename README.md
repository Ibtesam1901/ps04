# FS-PS04: Unified Digital Identity & Document Vault

[![Status: Production Grade MVP](https://img.shields.io/badge/Status-Hackathon--Ready-emerald.svg)]()
[![TypeScript: 100%](https://img.shields.io/badge/TypeScript-Strict-blue.svg)]()
[![Security: Zero--Trust](https://img.shields.io/badge/Authorization-Backend--Enforced-indigo.svg)]()

A sovereign, secure, and privacy-preserving web application enabling citizens to maintain a master identity profile, store credentials in a private vault, autofill applications, and grant **granular, auditable, and immediately revocable consent** to external verifying organizations.

---

## 1. System Architecture

The application is engineered as a **Modular Monolith** with strict isolation of concerns, zero-trust backend authorization, and cryptographic integrity:

```mermaid
flowchart TD
    subgraph Client ["Frontend Client (React + TypeScript + Vite + Tailwind)"]
        UI[User Dashboard & Vault UI]
        TPUI[Simulated Third-Party Verification Portal]
        CS[Typed API Client Service]
    end

    subgraph Backend ["Backend API Service (Node.js + Express + TypeScript)"]
        RT[API Routes /api/*]
        MW[Auth, MIME Magic Bytes & Security Middleware]
        SVC[Domain Services: Profile, Document, Application, Consent, Retrieval, Audit]
        REP[Relational Repositories & Security Adapters]
    end

    subgraph Storage ["Storage & Database"]
        DB[(Relational Database: Profiles, Applications, Normalized Consent Scopes)]
        ST[(Private Document Bucket: Opaque Storage Keys)]
        LOG[(Immutable Audit Trail: Access Decisions & Revocations)]
    end

    UI --> CS
    TPUI --> CS
    CS -->|HTTP + Bearer Token| RT
    RT --> MW --> SVC --> REP
    REP --> DB
    REP --> ST
    REP --> LOG
```

### Trust Model & Security Principles
1. **Zero Client Trust**: All user identifiers, consent IDs, requested fields, document IDs, and scopes are validated server-side.
2. **Server-Enforced Granular Consent**: Possession of a consent ID is never sufficient. The backend validates recipient context, active non-revoked status, expiration timestamp, and matches requested items against normalized consent scopes (`consent_fields`, `consent_documents`).
3. **Private Document Vault**: Documents reside strictly in private storage with opaque storage keys; files are streamed through authenticated server endpoints with MIME/byte validation and ownership checks. No public URLs exist.
4. **Immediate Revocation Enforcement**: Revoking a consent immediately blocks any subsequent platform-mediated retrieval attempt with recorded audit trail.
5. **Autofill vs. Consent Separation**: Profile autofill in application forms is purely a user convenience mechanism. Third-party data access requires an explicit, separate consent grant workflow.

---

## 2. Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, React Router DOM v6.
- **Backend API**: Node.js v24, Express, TypeScript, Multer, JWT, Bcrypt.
- **Database & Storage**:
  - Relational Schema with normalized scope tables (`profiles`, `documents`, `applications`, `application_requirements`, `consent_requests`, `consent_request_fields`, `consent_request_documents`, `consents`, `consent_fields`, `consent_documents`, `access_logs`).
  - Native Supabase PostgreSQL / Supabase Storage adapter support + robust transactional local file/relational engine for zero-friction offline evaluation.
- **Testing**: Node.js Native Test Runner (`node:test`) with full end-to-end integration test suite.

---

## 3. Getting Started & Installation

### Prerequisites
- **Node.js** (v18+ or v20+ / v24)
- **npm** (v9+ / v11)

### Setup & Run Commands

1. **Clone & Install Dependencies**:
   ```bash
   cd z:\RG
   npm install
   ```

2. **Environment Configuration**:
   ```bash
   cp .env.example .env
   ```
   *(Defaults are pre-configured for local execution with zero manual setup required).*

3. **Build All Workspaces**:
   ```bash
   npm run build
   ```

4. **Run Automated Test Suite**:
   ```bash
   npm run test
   ```
   *Expected: 9/9 integration tests passing (Auth, Profile, Private Vault, Autofill Readiness, Granular Consent, Scoped Retrieval, Revocation 403, and Audit Logging).*

5. **Start Development Servers**:
   ```bash
   npm run dev
   ```
   - **Identity Vault (Frontend)**: [http://localhost:5173](http://localhost:5173)
   - **Backend API Service**: [http://localhost:5000/api](http://localhost:5000/api)
   - **Simulated Third-Party Portal**: [http://localhost:5173/demo-recipient](http://localhost:5173/demo-recipient)

---

## 4. Repeatable Demonstration Script

Follow this exact walkthrough to evaluate all P0 hackathon deliverables:

### Step 1: User Registration & Vault Sign In
1. Navigate to `http://localhost:5173/auth/login`.
2. Click **"Autofill Demo Account (Aarav Sharma)"** or create a new account via the Register tab.
3. Sign in to enter the **Identity Vault Dashboard**.

### Step 2: Master Identity Profile & Private Document Upload
1. Open **My Identity Profile**:
   - Click **"Load Synthetic Persona (Aarav Sharma)"** to populate student attributes (B.Tech CSE, State Institute of Technology).
   - Click **"Save & Persist Profile"** (persisted server-side).
2. Open **Document Vault**:
   - Click **"Upload Document"** -> choose **"One-Click Synthetic Demo Documents: Marks Card (PDF)"**.
   - Click **"Encrypt & Store File"**.
   - Verify: Document appears in the private vault with verified category, size, and timestamp.

### Step 3: Application Autofill Showcase
1. Open **Application Catalogue**:
   - Observe **State Higher Education Merit Scholarship 2026**.
   - Note the **Readiness Score** indicating missing vs. provided items.
2. Click **"Apply with Autofill"**:
   - Observe: Form fields are prefilled automatically with `[from vault]` tags.
   - Matching documents from your vault are linked automatically.

### Step 4: Third-Party Request & Granular Scope Review
1. Open the **Third-Party Portal Simulator** by clicking the top banner button or visiting `http://localhost:5173/demo-recipient`.
2. Under **Step 1**, select **State Higher Education Merit Scholarship** and click **"Initiate Consent Request to Vault"**.
3. Click the generated link to review the request in your Vault:
   - Notice: You can **deselect individual fields** (e.g. uncheck Phone Number) and **select only specific documents**.
   - Set validity timer (e.g. 24 Hours).
   - Click **"Grant Selective Consent"**.

### Step 5: Authorized Retrieval & Granular Scope Proof
1. Return to the **Third-Party Portal Simulator**.
2. Select the granted consent and click **"Fetch Authorized Profile Data"**:
   - Result: Only approved fields (Full Name, Email, Institution) are returned!
   - **Security Proof**: Unchecked attributes (Phone Number) are completely omitted by the backend API.
   - Click **"Download Scoped Document"** to stream the authorized Marks Card.
3. Switch to **Activity & Audit Logs** in the Vault to view the recorded `retrieval_allowed` event.

### Step 6: Revocation Proof (Immediate 403 Access Denial)
1. In the Vault, navigate to **Sharing & Consent**.
2. Locate the active consent grant and click **"Revoke Access"**. Confirm revocation.
3. Return to the **Third-Party Portal Simulator** and click **"Fetch Authorized Profile Data"** again:
   - Result: **HTTP 403 Forbidden — Access Denied: Consent has been revoked by the owner**.
4. Check **Activity & Audit Logs**:
   - Both `consent_revoked` and `retrieval_denied` events are recorded with exact timestamps.

---

## 5. Acceptance Criteria Checklist

| Requirement ID | Acceptance Criterion | Status |
|---|---|:---:|
| **FR-01** | User can register, login, and maintain an authenticated session. | ✅ PASS |
| **FR-02** | User can create, view, edit, and persist their master identity profile. | ✅ PASS |
| **FR-03** | User can upload, list, download, and delete private documents with MIME & magic byte checks. | ✅ PASS |
| **FR-04** | Seeded application catalogue (Scholarship, Internship) is accessible. | ✅ PASS |
| **FR-05** | Application forms autofill from saved profile values with readiness indicators. | ✅ PASS |
| **FR-06** | Simulated third-party portal can initiate a structured consent request. | ✅ PASS |
| **FR-07** | User reviews consent requests and grants selective field and document scopes. | ✅ PASS |
| **FR-08** | Third-party retrieves only authorized attributes and documents via backend APIs. | ✅ PASS |
| **FR-09** | Revoking consent immediately blocks subsequent third-party retrieval attempts (HTTP 403). | ✅ PASS |
| **FR-10** | Comprehensive immutable activity history logs requests, grants, denials, and access attempts. | ✅ PASS |
| **FR-11** | Application readiness score dynamically calculates missing vs provided requirements. | ✅ PASS |
| **FR-12** | Automatic expiration validation supported at retrieval time. | ✅ PASS |
| **FR-13** | Controlled in-browser document streaming without exposing public storage URLs. | ✅ PASS |

---

## 6. Security Boundaries & Limitations
- **Demonstration Scope**: Uses synthetic student personas and demo documents. Real government identity systems (Aadhaar, DigiLocker, PAN) are intentionally excluded.
- **Revocation Scope**: Platform revocation strictly blocks future platform-mediated retrieval. Revocation cannot erase data that an external recipient previously downloaded.
