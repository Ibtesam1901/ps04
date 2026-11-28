# Repeatable Demo Guide — FS-PS04

## Step-by-Step Hackathon Demonstration Script

### Step 1: User Registration & Login
1. Navigate to `http://localhost:5173/auth/register` (or click "Create Demo Account").
2. Pre-filled with synthetic demo identity:
   - Name: Aarav Sharma
   - Email: aarav.sharma@example.edu
3. Sign in to open the **Identity Vault Dashboard**.

### Step 2: Manage Profile & Upload Documents
1. Navigate to **My Profile** — observe full pre-filled synthetic student details.
2. Navigate to **Document Vault** — upload synthetic documents:
   - Sample Transcript / Marks Card (`marks_card.pdf`)
   - Sample Student Identity Card (`student_id.png`)
   - Sample Resume (`resume.pdf`)
3. Note: Files are stored in private storage with opaque UUID keys.

### Step 3: Explore Application Catalogue & Readiness
1. Navigate to **Applications** -> Select **State Higher Education Merit Scholarship 2026**.
2. Notice the **Readiness Score** and **Missing Documents Checklist**.
3. View the **Prefilled Application Form** — profile values are loaded automatically.

### Step 4: Third-Party Consent Request Flow
1. Switch to the **Third-Party Demo Portal** (`/demo-recipient`).
2. Recipient: **Department of Higher Education**.
3. Initiate data request for Aarav Sharma asking for Name, Email, Institution, Semester, and Marks Card.
4. Consent Request appears in User's Vault **Consent Inbox**.

### Step 5: Granular Consent Review & Grant
1. Open the Consent Review screen.
2. Uncheck an optional field (e.g., Phone or Student ID) to demonstrate **Granular Scoping**.
3. Set optional 24-hour expiration.
4. Click **Grant Consent**.

### Step 6: Third-Party Authorized Retrieval
1. Return to the **Third-Party Portal**.
2. Click **Fetch Authorized Profile & Documents**.
3. Observe: Approved fields and the Marks Card are successfully retrieved and displayed.
4. Switch to **Audit Activity** in the vault — observe recorded `retrieval_allowed` event.

### Step 7: Revocation & Immediate Denial Demonstration
1. In the vault, navigate to **Sharing & Permissions**.
2. Click **Revoke Access** on the active consent grant. Confirm the action.
3. Return to the **Third-Party Portal** and click **Re-fetch Document**.
4. Result: **HTTP 403 Forbidden — Consent Revoked**.
5. Switch to **Audit Activity** — observe recorded `consent_revoked` and `retrieval_denied` events.
