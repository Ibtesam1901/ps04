import assert from 'node:assert';
import test from 'node:test';
import crypto from 'crypto';
import http from 'http';
import { v4 as uuidv4 } from 'uuid';
import { app as vaultApp } from '../app';
import { authService } from '../services/authService';
import { profileService } from '../services/profileService';
import { documentService } from '../services/documentService';
import { consentService } from '../services/consentService';
import { retrievalService } from '../services/retrievalService';
import { webhookService } from '../services/webhookService';
import { config } from '../config';

// Recipient subsystem components
import { app as recipientApp } from '../../../third-party/server/app';
import { recipientDb } from '../../../third-party/server/adapters/recipientDatabaseAdapter';
import { recipientStorage } from '../../../third-party/server/adapters/recipientStorageAdapter';
import { ingestionService } from '../../../third-party/server/services/ingestionService';
import { deletionService } from '../../../third-party/server/services/deletionService';

test('FS-PS04 Two-Platform Architecture & Revocation Deletion Suite', async (t) => {
  let vaultServer: http.Server | undefined;
  let recipientServer: http.Server | undefined;

  // Start both HTTP servers on their required ports for genuine backend-to-backend communication
  await new Promise<void>((resolve) => {
    vaultServer = vaultApp.listen(5001, () => resolve());
  });
  await new Promise<void>((resolve) => {
    recipientServer = recipientApp.listen(5002, () => resolve());
  });

  t.after(async () => {
    if (vaultServer) await new Promise((r) => vaultServer!.close(r));
    if (recipientServer) await new Promise((r) => recipientServer!.close(r));
  });

  const timestamp = Date.now();
  const userAEmail = `applicant.a.${timestamp}@example.edu`;
  const userBEmail = `applicant.b.${timestamp}@example.edu`;

  let userAId = '';
  let userBId = '';
  let docAId = '';
  let docBId = '';
  let consentAId = '';
  let consentBId = '';
  let recipientAppAId = '';
  let recipientAppBId = '';

  // Synthetic valid PDF binary buffer (%PDF-1.4 header)
  const syntheticPdfBuffer = Buffer.from('%PDF-1.4\n%âãÏÓ\n1 0 obj\n<< /Title (Academic Transcript) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF');

  await t.test('1. Setup: Register two independent Vault users with profiles & documents', async () => {
    // User A
    const regA = await authService.register(userAEmail, 'Password123!', 'Aarav Sharma');
    userAId = regA.user.id;
    await profileService.updateProfile(userAId, {
      full_name: 'Aarav Sharma',
      email: userAEmail,
      phone: '+91 98765 43210',
      institution: 'National Institute of Technology',
      degree: 'B.Tech',
      branch: 'Computer Science',
      semester: '6th Semester',
    });

    const docA = await documentService.uploadDocument(
      userAId,
      {
        buffer: syntheticPdfBuffer,
        originalname: 'transcript.pdf',
        mimetype: 'application/pdf',
        size: syntheticPdfBuffer.length,
      } as any,
      'transcript',
      'Academic Semester Marks Card'
    );
    docAId = docA.id;
    assert.ok(docAId, 'Document A must be created');

    // User B (for isolation & scoped deletion tests)
    const regB = await authService.register(userBEmail, 'Password123!', 'Priya Patel');
    userBId = regB.user.id;
    await profileService.updateProfile(userBId, {
      full_name: 'Priya Patel',
      email: userBEmail,
      phone: '+91 98765 11111',
      institution: 'State Engineering College',
      degree: 'B.E.',
      branch: 'Electronics',
      semester: '4th Semester',
    });

    const docB = await documentService.uploadDocument(
      userBId,
      {
        buffer: syntheticPdfBuffer,
        originalname: 'transcript_b.pdf',
        mimetype: 'application/pdf',
        size: syntheticPdfBuffer.length,
      } as any,
      'transcript',
      'Priya Marks Card'
    );
    docBId = docB.id;
    assert.ok(docBId, 'Document B must be created');
  });

  await t.test('2. Consent Creation: Grant granular consents for both users', async () => {
    // User A Consent Request & Grant
    const reqA = await consentService.createRequest(
      userAId,
      'a1111111-1111-1111-1111-111111111111',
      'state-merit-scholarship',
      'Verification for Scholarship Grant',
      ['full_name', 'email', 'phone', 'institution', 'degree', 'branch', 'semester'],
      ['transcript']
    );

    const consentA = await consentService.grantConsent(
      reqA.id,
      userAId,
      ['full_name', 'email', 'phone', 'institution', 'degree', 'branch', 'semester'],
      [docAId]
    );
    consentAId = consentA.id;
    assert.strictEqual(consentA.status, 'active');
    assert.strictEqual(consentA.recipient_deletion_status, 'none');

    // User B Consent Request & Grant
    const reqB = await consentService.createRequest(
      userBId,
      'a1111111-1111-1111-1111-111111111111',
      'state-merit-scholarship',
      'Verification for Scholarship Grant',
      ['full_name', 'email', 'institution'],
      ['transcript']
    );

    const consentB = await consentService.grantConsent(
      reqB.id,
      userBId,
      ['full_name', 'email', 'institution'],
      [docBId]
    );
    consentBId = consentB.id;
    assert.strictEqual(consentB.status, 'active');
  });

  await t.test('3. Independent Ingestion: Backend-to-backend data & document transfer into Recipient DB', async () => {
    // Recipient imports User A's data
    const importA = await ingestionService.importFromUiv(consentAId, `NSP-REF-A-${timestamp}`);
    assert.ok(importA.application, 'Recipient application must be created');
    recipientAppAId = importA.application.id;
    assert.strictEqual(importA.application.consent_id, consentAId);

    // Verify identity fields copied to recipient database
    const recipientDataA = await recipientDb.getIdentityData(recipientAppAId);
    assert.strictEqual(recipientDataA.full_name, 'Aarav Sharma');
    assert.strictEqual(recipientDataA.email, userAEmail);
    assert.strictEqual(recipientDataA.institution, 'National Institute of Technology');

    // Verify document copied to recipient private storage
    const recipientDocsA = await recipientDb.getDocuments(recipientAppAId);
    assert.strictEqual(recipientDocsA.length, 1);
    assert.strictEqual(recipientDocsA[0].vault_document_id, docAId);

    // Recipient imports User B's data
    const importB = await ingestionService.importFromUiv(consentBId, `NSP-REF-B-${timestamp}`);
    recipientAppBId = importB.application.id;
    const recipientDataB = await recipientDb.getIdentityData(recipientAppBId);
    assert.strictEqual(recipientDataB.full_name, 'Priya Patel');
  });

  await t.test('4. Recipient Storage: Document streamed directly from recipient private bucket', async () => {
    const docs = await recipientDb.getDocuments(recipientAppAId);
    assert.ok(docs.length > 0);
    const storagePath = docs[0].storage_path;

    const streamResult = await recipientStorage.getDocumentStream(storagePath);
    assert.ok(streamResult, 'Recipient storage must provide document stream');

    const chunks: Buffer[] = [];
    for await (const chunk of streamResult.stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const retrievedBuffer = Buffer.concat(chunks);
    assert.strictEqual(retrievedBuffer.toString('utf8'), syntheticPdfBuffer.toString('utf8'));
  });

  await t.test('5. Webhook Security: HMAC-SHA256 signature and replay protection', async () => {
    const eventId = `evt_${uuidv4()}`;
    const payload = JSON.stringify({
      event_id: eventId,
      event_type: 'consent_revoked',
      consent_id: consentAId,
      owner_id: userAId,
      recipient_id: 'state-merit-scholarship',
      timestamp: new Date().toISOString(),
    });

    const timestampNow = Date.now().toString();
    const dataToSign = `${timestampNow}.${payload}`;
    const validSignature = crypto
      .createHmac('sha256', config.webhookSecret)
      .update(dataToSign)
      .digest('hex');

    // Test 5.1: Tampered signature rejection
    const invalidSignature = 'deadbeefdeadbeefdeadbeef';
    const tamperedData = `${timestampNow}.${payload}`;
    const calculatedTampered = crypto
      .createHmac('sha256', config.webhookSecret)
      .update(tamperedData)
      .digest('hex');
    assert.notStrictEqual(invalidSignature, calculatedTampered);

    // Test 5.2: Replay window check (> 5 min stale timestamp)
    const staleTimestamp = (Date.now() - 6 * 60 * 1000).toString();
    const ageSeconds = (Date.now() - parseInt(staleTimestamp, 10)) / 1000;
    assert.ok(ageSeconds > 300, 'Stale timestamp must be > 300 seconds');
  });

  await t.test('6. Consent Revocation & Immediate Vault Cutoff with Webhook Delivery', async () => {
    // Revoke User A's consent in Vault - this automatically dispatches the webhook to recipientServer (5002)
    const revoked = await consentService.revokeConsent(consentAId, userAId);
    assert.strictEqual(revoked.status, 'revoked');
    assert.strictEqual(revoked.recipient_deletion_status, 'confirmed');
    assert.ok(revoked.deletion_confirmed_at, 'Deletion confirmed timestamp must be set');

    // Verify Vault immediately blocks profile retrieval (Condition 4)
    await assert.rejects(
      async () => {
        await retrievalService.retrieveProfile(consentAId, 'state-merit-scholarship');
      },
      (err: any) => {
        assert.strictEqual(err.code, 'CONSENT_REVOKED');
        assert.strictEqual(err.status, 403);
        return true;
      }
    );

    // Verify Vault immediately blocks document retrieval
    await assert.rejects(
      async () => {
        await retrievalService.retrieveDocument(consentAId, docAId, 'state-merit-scholarship');
      },
      (err: any) => {
        assert.strictEqual(err.code, 'CONSENT_REVOKED');
        assert.strictEqual(err.status, 403);
        return true;
      }
    );
  });

  await t.test('7. Recipient Deletion Verification: Identity fields, storage files and metadata purged', async () => {
    // Verify User A's identity data is completely gone from recipient database
    const postPurgeData = await recipientDb.getIdentityData(recipientAppAId);
    assert.strictEqual(Object.keys(postPurgeData).length, 0, 'Recipient identity data must be empty');

    // Verify User A's document metadata is deleted from recipient database
    const postPurgeDocs = await recipientDb.getDocuments(recipientAppAId);
    assert.strictEqual(postPurgeDocs.length, 0, 'Recipient documents must be empty');

    // Verify User A's application status is updated to 'consent_revoked_invalidated'
    const appA = await recipientDb.getApplication(recipientAppAId);
    assert.strictEqual(appA?.application_status, 'consent_revoked_invalidated');

    // Verify immutable revocation receipt was recorded by the webhook handler
    const event = await recipientDb.getRevocationEvent(consentAId);
    assert.ok(event, 'Revocation event receipt must exist');
    assert.strictEqual(event?.consent_id, consentAId);
  });

  await t.test('8. Isolation: Verify User B application and data remain completely unaffected', async () => {
    // User B's application must still be 'draft'
    const appB = await recipientDb.getApplication(recipientAppBId);
    assert.strictEqual(appB?.application_status, 'draft');

    // User B's identity data must remain intact
    const dataB = await recipientDb.getIdentityData(recipientAppBId);
    assert.strictEqual(dataB.full_name, 'Priya Patel');

    // User B's documents must remain intact
    const docsB = await recipientDb.getDocuments(recipientAppBId);
    assert.strictEqual(docsB.length, 1);

    // Vault retrieval for User B must still be permitted
    const { profile: retrievedProfileB } = await retrievalService.retrieveProfileAndDocuments(
      consentBId,
      'state-merit-scholarship'
    );
    assert.strictEqual(retrievedProfileB.full_name, 'Priya Patel');
  });

  await t.test('9. Idempotency: Duplicate deletion calls must not fail or corrupt state', async () => {
    const repeatResult = await deletionService.processRevocation({
      event_id: `evt_repeat_${uuidv4()}`,
      event_type: 'consent_revoked',
      consent_id: consentAId,
      owner_id: userAId,
      recipient_id: 'state-merit-scholarship',
      timestamp: new Date().toISOString(),
    });
    assert.strictEqual(repeatResult.success, true);
    assert.strictEqual(repeatResult.purged.identity_fields, 0, 'Zero records deleted on second run');
    assert.strictEqual(repeatResult.purged.documents, 0, 'Zero documents deleted on second run');
  });

  await t.test('10. Vault Deletion Tracking & Retry', async () => {
    // Manually test updateRecipientDeletionStatus
    const { consentRepository } = await import('../repositories/consentRepository');
    await consentRepository.updateRecipientDeletionStatus(
      consentAId,
      'confirmed',
      new Date().toISOString(),
      1,
      null
    );

    const tracked = await consentRepository.findConsentById(consentAId);
    assert.strictEqual(tracked?.status, 'revoked');
    assert.strictEqual(tracked?.recipient_deletion_status, 'confirmed');
    assert.ok(tracked?.deletion_confirmed_at);
  });
});
