import { v4 as uuidv4 } from 'uuid';
import { recipientDb } from '../adapters/recipientDatabaseAdapter';
import { recipientStorage } from '../adapters/recipientStorageAdapter';
import { config } from '../config';
import { ScholarshipApplication, ReceivedDocument, DocumentCategory } from '@unified-vault/shared';

export class IngestionService {
  /**
   * Independently contacts the Identity Vault backend to validate active consent,
   * retrieves approved identity attributes & documents, transfers them to recipient storage,
   * and persists them into the independent recipient database.
   */
  public async importFromUiv(
    consentId: string,
    applicantRef?: string
  ): Promise<{
    application: ScholarshipApplication;
    identityData: Record<string, string>;
    documents: ReceivedDocument[];
  }> {
    if (!consentId) {
      const error: any = new Error('consent_id is required');
      error.status = 400;
      throw error;
    }

    // 1. Server-to-server call to UIV to retrieve verified profile & document list
    const profileUrl = `${config.uivApiBaseUrl}/third-party/consents/${consentId}/profile`;
    const profileRes = await fetch(profileUrl, {
      method: 'GET',
      headers: {
        'x-recipient-id': config.recipientId,
      },
    });

    if (!profileRes.ok) {
      let errBody: any;
      try {
        errBody = await profileRes.json();
      } catch {
        errBody = { error: { message: `UIV request failed with status ${profileRes.status}` } };
      }
      const error: any = new Error(errBody.error?.message || 'Failed to retrieve authorized data from Identity Vault');
      error.status = profileRes.status;
      error.code = errBody.error?.code;
      throw error;
    }

    const { data } = await profileRes.json();
    const authorizedProfile = data.profile || {};
    const authorizedDocs = data.documents || [];

    // 2. Create or update the recipient's application record
    const ref = applicantRef || `SCH-2026-${Math.floor(10000 + Math.random() * 90000)}`;
    const application = await recipientDb.createOrGetApplication(
      ref,
      'State Higher Education Merit Scholarship 2026',
      consentId
    );

    // 3. Persist received identity attributes into the recipient database
    await recipientDb.saveIdentityData(
      application.id,
      consentId,
      config.recipientId,
      authorizedProfile
    );

    // 4. Server-to-server document retrieval & private storage transfer
    const savedDocuments: ReceivedDocument[] = [];
    for (const doc of authorizedDocs) {
      try {
        const docStreamUrl = `${config.uivApiBaseUrl}/third-party/consents/${consentId}/documents/${doc.id}?recipient_id=${config.recipientId}`;
        const docRes = await fetch(docStreamUrl);

        if (docRes.ok) {
          const arrayBuf = await docRes.arrayBuffer();
          const buffer = Buffer.from(arrayBuf);
          const ext = doc.original_filename?.split('.').pop() || 'pdf';
          const recipientFilename = `rec_${uuidv4()}.${ext}`;

          // Save to recipient's private storage
          await recipientStorage.saveDocument(recipientFilename, buffer, doc.mime_type || 'application/pdf');

          // Save metadata into recipient database
          const recDoc: ReceivedDocument = {
            id: uuidv4(),
            application_id: application.id,
            consent_id: consentId,
            vault_document_id: doc.id,
            document_reference: `DOC-REC-${Math.floor(1000 + Math.random() * 9000)}`,
            document_name: doc.name || doc.display_name || 'Academic Transcript',
            document_category: (doc.category as DocumentCategory) || 'transcript',
            storage_path: recipientFilename,
            mime_type: doc.mime_type || 'application/pdf',
            file_size: buffer.length,
            received_at: new Date().toISOString(),
          };

          const saved = await recipientDb.saveDocument(recDoc);
          savedDocuments.push(saved);
        } else {
          console.warn(`[INGESTION]: Document fetch failed for ${doc.id}: status ${docRes.status}`);
        }
      } catch (err: any) {
        console.error(`[INGESTION]: Error transferring document ${doc.id}:`, err.message);
      }
    }

    // 5. Audit logging in recipient database
    await recipientDb.logAccess({
      id: uuidv4(),
      application_id: application.id,
      consent_id: consentId,
      action: 'uiv_data_imported',
      status: 'success',
      timestamp: new Date().toISOString(),
      details: {
        fields_imported: Object.keys(authorizedProfile).length,
        documents_transferred: savedDocuments.length,
      },
    });

    const identityData = await recipientDb.getIdentityData(application.id);

    return {
      application,
      identityData,
      documents: savedDocuments,
    };
  }
}

export const ingestionService = new IngestionService();
