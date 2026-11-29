import { v4 as uuidv4 } from 'uuid';
import { consentRepository } from '../repositories/consentRepository';
import { applicationRepository } from '../repositories/applicationRepository';
import { documentRepository } from '../repositories/documentRepository';
import { auditRepository } from '../repositories/auditRepository';
import { webhookService } from './webhookService';
import { ConsentRequest, ConsentRecord } from '@unified-vault/shared';

export class ConsentService {
  public async createRequest(
    ownerId: string,
    applicationId: string,
    recipientId: string,
    purpose: string,
    requestedFields: string[],
    requestedDocumentCategories: string[],
    callbackUrl?: string | null
  ): Promise<ConsentRequest> {
    const app = await applicationRepository.findById(applicationId);
    if (!app) {
      const error: any = new Error('Invalid application ID');
      error.status = 400;
      error.code = 'INVALID_APPLICATION';
      throw error;
    }

    // Validate callbackUrl if provided: must be a local or trusted host (http://localhost:* or http://127.0.0.1:*)
    if (callbackUrl) {
      let parsed: URL;
      try {
        parsed = new URL(callbackUrl);
      } catch {
        const error: any = new Error('Malformed callback URL');
        error.status = 400;
        error.code = 'MALFORMED_CALLBACK_URL';
        throw error;
      }
      const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
      if (!isLocal) {
        const error: any = new Error('Invalid callback URL: must target trusted client origin');
        error.status = 400;
        error.code = 'INVALID_CALLBACK_URL';
        throw error;
      }
    }

    const requestId = uuidv4();
    const now = new Date().toISOString();

    const requestRecord: ConsentRequest = {
      id: requestId,
      owner_id: ownerId,
      application_id: app.id,
      recipient_id: recipientId,
      purpose,
      status: 'pending',
      callback_url: callbackUrl || null,
      created_at: now,
      updated_at: now,
      requested_fields: requestedFields,
      requested_document_categories: requestedDocumentCategories,
    };

    const created = await consentRepository.createRequest(
      requestRecord,
      requestedFields,
      requestedDocumentCategories
    );

    await auditRepository.log({
      id: uuidv4(),
      owner_id: ownerId,
      recipient_id: recipientId,
      application_id: app.id,
      event_type: 'consent_requested',
      resource_type: 'consent_request',
      resource_id: requestId,
      outcome: 'success',
      reason: `Recipient '${recipientId}' requested access for purpose: ${purpose}`,
      created_at: now,
    });

    return created;
  }

  public async getRequest(requestId: string, currentUserId: string): Promise<ConsentRequest> {
    const req = await consentRepository.findRequestById(requestId);
    if (!req) {
      const error: any = new Error('Consent request not found');
      error.status = 404;
      error.code = 'REQUEST_NOT_FOUND';
      throw error;
    }

    // Must be requested for current user, demo recipient, or pending external request being reviewed by the user
    if (req.owner_id !== currentUserId && req.recipient_id !== currentUserId) {
      if (req.status === 'pending') {
        // Automatically bind pending external authorization request to currently authenticated reviewing user
        req.owner_id = currentUserId;
        await consentRepository.updateRequestOwner(requestId, currentUserId);
      } else {
        const error: any = new Error('Unauthorized to view this consent request');
        error.status = 403;
        error.code = 'ACCESS_DENIED';
        throw error;
      }
    }

    return req;
  }

  public async getRequestPublic(requestId: string): Promise<ConsentRequest> {
    const req = await consentRepository.findRequestById(requestId);
    if (!req) {
      const error: any = new Error('Consent request not found');
      error.status = 404;
      error.code = 'REQUEST_NOT_FOUND';
      throw error;
    }
    return req;
  }

  public async grantConsent(
    requestId: string,
    ownerId: string,
    selectedFields: string[],
    selectedDocumentIds: string[],
    expiresAt?: string | null
  ): Promise<ConsentRecord> {
    const req = await this.getRequest(requestId, ownerId);

    if (req.owner_id !== ownerId) {
      const error: any = new Error('Only the identity owner can grant consent');
      error.status = 403;
      error.code = 'OWNER_MISMATCH';
      throw error;
    }

    if (req.status !== 'pending') {
      const error: any = new Error(`Cannot grant consent on request with status '${req.status}'`);
      error.status = 400;
      error.code = 'INVALID_REQUEST_STATUS';
      throw error;
    }

    // Verify all selected document IDs actually belong to the owner
    const userDocs = await documentRepository.findByOwnerId(ownerId);
    const userDocIds = new Set(userDocs.map((d) => d.id));
    for (const docId of selectedDocumentIds) {
      if (!userDocIds.has(docId)) {
        const error: any = new Error(`Document ID '${docId}' does not belong to the authenticated owner`);
        error.status = 403;
        error.code = 'DOCUMENT_OWNERSHIP_MISMATCH';
        throw error;
      }
    }

    const consentId = uuidv4();
    const now = new Date().toISOString();

    const consent: ConsentRecord = {
      id: consentId,
      owner_id: ownerId,
      application_id: req.application_id,
      recipient_id: req.recipient_id,
      consent_request_id: req.id,
      purpose: req.purpose,
      status: 'active',
      granted_at: now,
      expires_at: expiresAt || null,
      revoked_at: null,
      created_at: now,
      updated_at: now,
      granted_fields: selectedFields,
      granted_document_ids: selectedDocumentIds,
    };

    const created = await consentRepository.createConsent(consent, selectedFields, selectedDocumentIds);
    await consentRepository.updateRequestStatus(requestId, 'granted');

    await auditRepository.log({
      id: uuidv4(),
      owner_id: ownerId,
      recipient_id: req.recipient_id,
      application_id: req.application_id,
      consent_id: consentId,
      event_type: 'consent_granted',
      resource_type: 'consent',
      resource_id: consentId,
      outcome: 'success',
      reason: `User granted ${selectedFields.length} fields and ${selectedDocumentIds.length} documents`,
      created_at: now,
    });

    return created;
  }

  public async denyConsent(requestId: string, ownerId: string): Promise<void> {
    const req = await this.getRequest(requestId, ownerId);

    if (req.owner_id !== ownerId) {
      const error: any = new Error('Only the identity owner can deny consent');
      error.status = 403;
      error.code = 'OWNER_MISMATCH';
      throw error;
    }

    if (req.status !== 'pending') {
      const error: any = new Error(`Cannot deny request with status '${req.status}'`);
      error.status = 400;
      error.code = 'INVALID_REQUEST_STATUS';
      throw error;
    }

    await consentRepository.updateRequestStatus(requestId, 'denied');

    await auditRepository.log({
      id: uuidv4(),
      owner_id: ownerId,
      recipient_id: req.recipient_id,
      application_id: req.application_id,
      event_type: 'consent_denied',
      resource_type: 'consent_request',
      resource_id: requestId,
      outcome: 'denied',
      reason: 'User denied the consent request',
      created_at: new Date().toISOString(),
    });
  }

  public async listConsents(ownerId: string): Promise<ConsentRecord[]> {
    const list = await consentRepository.findConsentsByOwner(ownerId);
    const now = new Date();

    // Check expiry
    return list.map((c) => {
      if (c.status === 'active' && c.expires_at) {
        if (new Date(c.expires_at) <= now) {
          return { ...c, status: 'expired' };
        }
      }
      return c;
    });
  }

  public async getConsentByRequestId(requestId: string): Promise<ConsentRecord | undefined> {
    return await consentRepository.findConsentByRequestId(requestId);
  }

  public async revokeConsent(consentId: string, ownerId: string): Promise<ConsentRecord> {
    const consent = await consentRepository.findConsentById(consentId);
    if (!consent) {
      const error: any = new Error('Consent record not found');
      error.status = 404;
      error.code = 'CONSENT_NOT_FOUND';
      throw error;
    }

    if (consent.owner_id !== ownerId) {
      const error: any = new Error('Unauthorized to revoke this consent');
      error.status = 403;
      error.code = 'ACCESS_DENIED';
      throw error;
    }

    // Step 1: Immediately mark as revoked in Vault to block all future platform access
    await consentRepository.revokeConsent(consentId, ownerId);

    await auditRepository.log({
      id: uuidv4(),
      owner_id: ownerId,
      recipient_id: consent.recipient_id,
      application_id: consent.application_id,
      consent_id: consentId,
      event_type: 'consent_revoked',
      resource_type: 'consent',
      resource_id: consentId,
      outcome: 'success',
      reason: 'User revoked platform consent access in Identity Vault',
      created_at: new Date().toISOString(),
    });

    // Step 2: Dispatch authenticated HMAC webhook to recipient backend
    try {
      const deliveryResult = await webhookService.dispatchRevocation(
        consentId,
        ownerId,
        consent.recipient_id
      );

      if (deliveryResult.success) {
        await consentRepository.updateRecipientDeletionStatus(
          consentId,
          'confirmed',
          new Date().toISOString(),
          deliveryResult.attempts,
          null
        );

        await auditRepository.log({
          id: uuidv4(),
          owner_id: ownerId,
          recipient_id: consent.recipient_id,
          application_id: consent.application_id,
          consent_id: consentId,
          event_type: 'recipient_deletion_confirmed',
          resource_type: 'consent',
          resource_id: consentId,
          outcome: 'success',
          reason: `Recipient confirmed deletion via webhook (attempts: ${deliveryResult.attempts})`,
          created_at: new Date().toISOString(),
        });
      } else {
        await consentRepository.updateRecipientDeletionStatus(
          consentId,
          'failed',
          null,
          deliveryResult.attempts,
          deliveryResult.error || 'Recipient deletion webhook delivery failed'
        );

        await auditRepository.log({
          id: uuidv4(),
          owner_id: ownerId,
          recipient_id: consent.recipient_id,
          application_id: consent.application_id,
          consent_id: consentId,
          event_type: 'recipient_deletion_failed',
          resource_type: 'consent',
          resource_id: consentId,
          outcome: 'failure',
          reason: `Recipient deletion webhook delivery failed (attempts: ${deliveryResult.attempts}): ${deliveryResult.error}`,
          created_at: new Date().toISOString(),
        });
      }
    } catch (err: any) {
      await consentRepository.updateRecipientDeletionStatus(
        consentId,
        'failed',
        null,
        1,
        err.message || 'Unexpected error dispatching webhook'
      );
    }

    const updated = await consentRepository.findConsentById(consentId);
    return updated || consent;
  }

  public async retryConsentDeletion(consentId: string, ownerId: string): Promise<ConsentRecord> {
    const consent = await consentRepository.findConsentById(consentId);
    if (!consent) {
      const error: any = new Error('Consent record not found');
      error.status = 404;
      error.code = 'CONSENT_NOT_FOUND';
      throw error;
    }

    if (consent.owner_id !== ownerId) {
      const error: any = new Error('Unauthorized to manage this consent');
      error.status = 403;
      error.code = 'ACCESS_DENIED';
      throw error;
    }

    if (consent.status !== 'revoked') {
      const error: any = new Error('Can only retry deletion notification for revoked consents');
      error.status = 400;
      error.code = 'INVALID_STATUS';
      throw error;
    }

    const currentAttempts = consent.deletion_attempts || 0;
    await consentRepository.updateRecipientDeletionStatus(
      consentId,
      'pending',
      null,
      currentAttempts + 1,
      null
    );

    try {
      const deliveryResult = await webhookService.dispatchRevocation(
        consentId,
        ownerId,
        consent.recipient_id
      );

      const totalAttempts = currentAttempts + deliveryResult.attempts;

      if (deliveryResult.success) {
        await consentRepository.updateRecipientDeletionStatus(
          consentId,
          'confirmed',
          new Date().toISOString(),
          totalAttempts,
          null
        );

        await auditRepository.log({
          id: uuidv4(),
          owner_id: ownerId,
          recipient_id: consent.recipient_id,
          application_id: consent.application_id,
          consent_id: consentId,
          event_type: 'recipient_deletion_confirmed',
          resource_type: 'consent',
          resource_id: consentId,
          outcome: 'success',
          reason: `Recipient confirmed deletion on retry attempt (total: ${totalAttempts})`,
          created_at: new Date().toISOString(),
        });
      } else {
        await consentRepository.updateRecipientDeletionStatus(
          consentId,
          'failed',
          null,
          totalAttempts,
          deliveryResult.error || 'Recipient deletion retry failed'
        );

        await auditRepository.log({
          id: uuidv4(),
          owner_id: ownerId,
          recipient_id: consent.recipient_id,
          application_id: consent.application_id,
          consent_id: consentId,
          event_type: 'recipient_deletion_failed',
          resource_type: 'consent',
          resource_id: consentId,
          outcome: 'failure',
          reason: `Recipient deletion retry failed (total: ${totalAttempts}): ${deliveryResult.error}`,
          created_at: new Date().toISOString(),
        });
      }
    } catch (err: any) {
      await consentRepository.updateRecipientDeletionStatus(
        consentId,
        'failed',
        null,
        currentAttempts + 1,
        err.message || 'Unexpected error retrying webhook'
      );
    }

    const updated = await consentRepository.findConsentById(consentId);
    return updated || consent;
  }
}

export const consentService = new ConsentService();
