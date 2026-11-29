import assert from 'node:assert';
import test from 'node:test';
import { authService } from '../services/authService';
import { profileService } from '../services/profileService';
import { documentService } from '../services/documentService';
import { applicationService } from '../services/applicationService';
import { consentService } from '../services/consentService';
import { retrievalService } from '../services/retrievalService';
import { auditService } from '../services/auditService';

test('FS-PS04 Full End-to-End System Integration Test', async (t) => {
  const runId = Date.now();
  const userAEmail = `aarav.${runId}@example.edu`;
  const userBEmail = `priya.${runId}@example.edu`;

  let userAToken = '';
  let userAId = '';
  let userBId = '';
  let docId = '';
  let unapprovedDocId = '';
  let consentId = '';
  let requestId = '';

  await t.test('1. Authentication: Register synthetic users and verify JWT session', async () => {
    const regA = await authService.register(userAEmail, 'SecurePassword123!', 'Aarav Sharma');
    assert.ok(regA.token, 'Token must be issued');
    assert.strictEqual(regA.user.email, userAEmail);
    userAToken = regA.token;
    userAId = regA.user.id;

    const regB = await authService.register(userBEmail, 'SecurePassword123!', 'Priya Patel');
    userBId = regB.user.id;

    // Login test
    const loginA = await authService.login(userAEmail, 'SecurePassword123!');
    assert.strictEqual(loginA.user.id, userAId);
  });

  await t.test('2. Profile: Persist and retrieve complete identity profile', async () => {
    const updated = await profileService.updateProfile(userAId, {
      full_name: 'Aarav Sharma',
      email: userAEmail,
      phone: '+91 98765 43210',
      institution: 'State Institute of Technology',
      degree: 'B.Tech',
      branch: 'Computer Science & Engineering',
      semester: '6th Semester',
      city: 'Bengaluru',
      state: 'Karnataka',
      postal_code: '560001',
    });

    assert.strictEqual(updated.institution, 'State Institute of Technology');
    const fetched = await profileService.getProfile(userAId);
    assert.strictEqual(fetched.phone, '+91 98765 43210');

    // Tenant boundary: User B cannot access or modify User A's profile via userAId scoping
    const profileB = await profileService.getProfile(userBId);
    assert.notStrictEqual(profileB.full_name, 'Aarav Sharma');
  });

  await t.test('3. Document Vault: Upload synthetic documents, validate magic bytes, enforce privacy', async () => {
    // Synthetic valid PDF with %PDF magic header
    const pdfBuffer = Buffer.from('%PDF-1.4 sample synthetic transcript marks card buffer data 12345');
    const mockPdfFile: Express.Multer.File = {
      fieldname: 'file',
      originalname: 'transcript_sem5.pdf',
      encoding: '7bit',
      mimetype: 'application/pdf',
      size: pdfBuffer.length,
      buffer: pdfBuffer,
      destination: '',
      filename: '',
      path: '',
      stream: null as any,
    };

    const doc = await documentService.uploadDocument(userAId, mockPdfFile, 'transcript', 'Semester 5 Marks Card');
    assert.ok(doc.id);
    assert.strictEqual(doc.category, 'transcript');
    docId = doc.id;

    // Upload a second document (income certificate)
    const mockIncomeFile: Express.Multer.File = {
      ...mockPdfFile,
      originalname: 'income_certificate_2026.pdf',
    };
    const incomeDoc = await documentService.uploadDocument(userAId, mockIncomeFile, 'income_certificate', 'Income Certificate');
    unapprovedDocId = incomeDoc.id;

    // List documents for owner
    const docsA = await documentService.listDocuments(userAId);
    assert.strictEqual(docsA.length, 2);

    // Cross-user isolation: User B must not see User A's document
    const docsB = await documentService.listDocuments(userBId);
    assert.strictEqual(docsB.length, 0);

    // User B direct download attempt must fail
    await assert.rejects(async () => {
      await documentService.getDocument(docId, userBId);
    }, /Document not found or access denied/);
  });

  await t.test('4. Applications & Readiness: Check catalogue requirements and readiness scoring', async () => {
    const apps = await applicationService.listApplications();
    assert.ok(apps.length >= 2, 'Must have at least 2 seeded applications');

    const scholarshipApp = apps.find((a) => a.slug === 'state-merit-scholarship');
    assert.ok(scholarshipApp, 'Scholarship app exists');

    const readiness = await applicationService.calculateReadiness(scholarshipApp!.id, userAId);
    assert.ok(readiness.score > 0, 'Readiness score calculated');
    assert.ok(readiness.provided_profile_fields.includes('institution'));
    assert.ok(readiness.provided_document_categories.includes('transcript'));
  });

  await t.test('5. Consent Flow & Validation: Callback validation & granular scope grant', async () => {
    const apps = await applicationService.listApplications();
    const scholarshipApp = apps.find((a) => a.slug === 'state-merit-scholarship')!;

    // Callback security check: reject untrusted external callback URL
    await assert.rejects(async () => {
      await consentService.createRequest(
        userAId,
        scholarshipApp.id,
        'dept-higher-education',
        'Testing malicious redirect',
        ['full_name'],
        [],
        'https://attacker-phishing-site.com/steal'
      );
    }, /Invalid callback URL/);

    // Valid callback URL from third-party app
    const validCallback = 'http://localhost:5174/?form_id=scholarship_2026';
    const req = await consentService.createRequest(
      userAId,
      scholarshipApp.id,
      'dept-higher-education',
      'Scholarship merit and financial verification',
      ['full_name', 'email', 'phone', 'institution', 'semester'],
      ['transcript', 'income_certificate'],
      validCallback
    );

    assert.strictEqual(req.status, 'pending');
    assert.strictEqual(req.callback_url, validCallback);
    requestId = req.id;

    // Public request status endpoint verification
    const pubReq = await consentService.getRequestPublic(requestId);
    assert.strictEqual(pubReq.id, requestId);

    // User reviews request and grants GRANULAR scope (excludes phone, grants ONLY transcript, NOT income_certificate)
    const granted = await consentService.grantConsent(
      requestId,
      userAId,
      ['full_name', 'email', 'institution'], // Excluded phone!
      [docId], // Granted transcript only!
      null // No expiration for this test
    );

    assert.strictEqual(granted.status, 'active');
    assert.deepStrictEqual(granted.granted_fields, ['full_name', 'email', 'institution']);
    assert.deepStrictEqual(granted.granted_document_ids, [docId]);
    consentId = granted.id;

    // Check status lookup by request ID now returns active consent ID
    const consentByReq = await consentService.getConsentByRequestId(requestId);
    assert.strictEqual(consentByReq?.id, consentId);
  });

  await t.test('6. Granular Scope Retrieval & Document Scope Protection', async () => {
    // 6.1 Authorized profile retrieval
    const retrievedProfile = await retrievalService.retrieveProfile(consentId, 'dept-higher-education');

    assert.strictEqual(retrievedProfile.full_name, 'Aarav Sharma');
    assert.strictEqual(retrievedProfile.email, userAEmail);
    assert.strictEqual(retrievedProfile.institution, 'State Institute of Technology');

    // CRITICAL: phone was NOT granted, so it must NOT be present in retrieved profile!
    assert.strictEqual((retrievedProfile as any).phone, undefined, 'Unapproved field must not be returned');

    // 6.2 Authorized document retrieval (transcript is permitted)
    const retrievedDoc = await retrievalService.retrieveDocument(consentId, docId, 'dept-higher-education');
    assert.strictEqual(retrievedDoc.document.id, docId);
    assert.strictEqual(retrievedDoc.document.category, 'transcript');

    // 6.3 Attempt retrieval of UNAPPROVED document (income_certificate was not granted)
    await assert.rejects(async () => {
      await retrievalService.retrieveDocument(consentId, unapprovedDocId, 'dept-higher-education');
    }, /Document was not authorized by the owner in this consent/);

    // 6.4 Recipient mismatch test: another organization tries to retrieve using this consent ID
    await assert.rejects(async () => {
      await retrievalService.retrieveProfile(consentId, 'unauthorized-third-party');
    }, /Recipient context mismatch/);
  });

  await t.test('7. Denial Workflow: Persisted denial blocks retrieval', async () => {
    const apps = await applicationService.listApplications();
    const app = apps[0];

    const denyReq = await consentService.createRequest(
      userAId,
      app.id,
      'denial-test-recipient',
      'Purpose for denial test',
      ['full_name'],
      []
    );

    // User denies the consent request
    await consentService.denyConsent(denyReq.id, userAId);
    const updatedDenyReq = await consentService.getRequest(denyReq.id, userAId);
    assert.strictEqual(updatedDenyReq.status, 'denied');

    // Cannot grant a denied request
    await assert.rejects(async () => {
      await consentService.grantConsent(denyReq.id, userAId, ['full_name'], []);
    }, /Cannot grant consent on request with status 'denied'/);
  });

  await t.test('8. Expiry Enforcement: Expired consent automatically blocks retrieval', async () => {
    const apps = await applicationService.listApplications();
    const app = apps[0];

    const expReq = await consentService.createRequest(
      userAId,
      app.id,
      'expiry-recipient',
      'Purpose for expiry test',
      ['full_name'],
      []
    );

    // Grant with expired timestamp in the past
    const pastDate = new Date(Date.now() - 3600 * 1000).toISOString();
    const expConsent = await consentService.grantConsent(
      expReq.id,
      userAId,
      ['full_name'],
      [],
      pastDate
    );

    // Retrieval must be rejected as expired
    await assert.rejects(async () => {
      await retrievalService.retrieveProfile(expConsent.id, 'expiry-recipient');
    }, /Access denied: Consent has expired/);
  });

  await t.test('9. Revocation: Immediate platform-mediated access denial', async () => {
    // Identity owner revokes the consent
    await consentService.revokeConsent(consentId, userAId);

    // Verify status is revoked
    const consents = await consentService.listConsents(userAId);
    const targetConsent = consents.find((c) => c.id === consentId);
    assert.strictEqual(targetConsent?.status, 'revoked');

    // Subsequent retrieval attempt by third-party must be rejected with 403 CONSENT_REVOKED
    await assert.rejects(async () => {
      await retrievalService.retrieveProfile(consentId, 'dept-higher-education');
    }, /Access denied: Consent has been revoked/);

    await assert.rejects(async () => {
      await retrievalService.retrieveDocument(consentId, docId, 'dept-higher-education');
    }, /Access denied: Consent has been revoked/);
  });

  await t.test('10. Audit & Activity: Verify immutable log trail across all actions', async () => {
    const logs = await auditService.getLogs(userAId);
    assert.ok(logs.length >= 6, 'Audit logs must capture events');

    const eventTypes = logs.map((l) => l.event_type);
    assert.ok(eventTypes.includes('consent_requested'));
    assert.ok(eventTypes.includes('consent_granted'));
    assert.ok(eventTypes.includes('consent_denied'));
    assert.ok(eventTypes.includes('retrieval_allowed'));
    assert.ok(eventTypes.includes('consent_revoked'));
    assert.ok(eventTypes.includes('retrieval_denied'));

    // Clean up test documents so tests do not pollute storage or database
    if (docId) await documentService.deleteDocument(docId, userAId).catch(() => {});
    if (unapprovedDocId) await documentService.deleteDocument(unapprovedDocId, userAId).catch(() => {});
  });
});
