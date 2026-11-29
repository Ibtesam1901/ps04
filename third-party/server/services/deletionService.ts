import { v4 as uuidv4 } from 'uuid';
import { recipientDb } from '../adapters/recipientDatabaseAdapter';
import { recipientStorage } from '../adapters/recipientStorageAdapter';
import { RevocationWebhookPayload, RevocationWebhookResponse } from '@unified-vault/shared';

export class DeletionService {
  /**
   * Processes an authenticated revocation event:
   * 1. Checks replay protection.
   * 2. Finds and deletes all physical files from recipient storage.
   * 3. Deletes received_documents metadata and received_identity_data.
   * 4. Updates associated scholarship application status to 'consent_revoked_invalidated'.
   * 5. Preserves a minimal revocation event receipt in revocation_events.
   * 6. Strictly scoped: Does NOT delete data from any other consent or applicant.
   * 7. Idempotent: repeated calls succeed without error.
   */
  public async processRevocation(
    payload: RevocationWebhookPayload
  ): Promise<RevocationWebhookResponse> {
    const { event_id, consent_id } = payload;
    const now = new Date().toISOString();

    // 1. Replay check
    const alreadyProcessed = await recipientDb.isEventProcessed(event_id);
    if (alreadyProcessed) {
      console.log(`[DELETION]: Event '${event_id}' was already processed. Returning idempotent success.`);
      return {
        success: true,
        event_id,
        purged: {
          identity_fields: 0,
          documents: 0,
          storage_files: 0,
          applications_invalidated: 0,
        },
        processed_at: now,
      };
    }

    // 2. Locate all recipient documents associated with this consent
    const documentsToDelete = await recipientDb.getDocumentsByConsentId(consent_id);
    let filesDeleted = 0;

    for (const doc of documentsToDelete) {
      try {
        const deleted = await recipientStorage.deleteDocument(doc.storage_path);
        if (deleted) filesDeleted++;
      } catch (err: any) {
        console.warn(`[DELETION]: Error purging recipient storage file '${doc.storage_path}':`, err.message);
      }
    }

    // 3. Purge database records for this consent
    const {
      identityFieldsDeleted,
      documentsDeleted,
      applicationsInvalidated,
    } = await recipientDb.deleteConsentData(consent_id);

    // 4. Record the immutable revocation event receipt
    await recipientDb.recordRevocationEvent({
      id: uuidv4(),
      consent_id,
      event_id,
      event_type: 'consent_revoked',
      status: 'processed',
      processed_at: now,
      details: {
        identity_fields_purged: identityFieldsDeleted,
        documents_purged: documentsDeleted,
        storage_files_purged: filesDeleted,
        applications_invalidated: applicationsInvalidated,
      },
    });

    // 5. Log in recipient access logs
    await recipientDb.logAccess({
      id: uuidv4(),
      consent_id,
      action: 'revocation_processed_data_purged',
      status: 'success',
      timestamp: now,
      details: {
        event_id,
        purged: {
          identity_fields: identityFieldsDeleted,
          documents: documentsDeleted,
          storage_files: filesDeleted,
        },
      },
    });

    console.log(
      `[DELETION]: Consent '${consent_id}' purged successfully: ${identityFieldsDeleted} fields, ${documentsDeleted} docs, ${filesDeleted} files.`
    );

    return {
      success: true,
      event_id,
      purged: {
        identity_fields: identityFieldsDeleted,
        documents: documentsDeleted,
        storage_files: filesDeleted,
        applications_invalidated: applicationsInvalidated,
      },
      processed_at: now,
    };
  }
}

export const deletionService = new DeletionService();
