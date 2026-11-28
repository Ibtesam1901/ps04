import { dbAdapter } from '../adapters/databaseAdapter';
import {
  ConsentRequest,
  ConsentRecord,
  ConsentStatus,
  ConsentRequestStatus,
} from '@unified-vault/shared';

export class ConsentRepository {
  // Consent Requests
  public createRequest(
    request: ConsentRequest,
    fields: string[],
    categories: string[]
  ): ConsentRequest {
    const state = dbAdapter.getState();
    state.consent_requests.push(request);

    fields.forEach((fieldKey) => {
      state.consent_request_fields.push({
        id: `${request.id}-f-${fieldKey}`,
        request_id: request.id,
        field_key: fieldKey,
      });
    });

    categories.forEach((cat) => {
      state.consent_request_documents.push({
        id: `${request.id}-d-${cat}`,
        request_id: request.id,
        document_category: cat,
      });
    });

    dbAdapter.saveState();
    return this.enrichRequest(request);
  }

  public findRequestById(id: string): ConsentRequest | undefined {
    const state = dbAdapter.getState();
    const req = state.consent_requests.find((r) => r.id === id);
    if (!req) return undefined;
    return this.enrichRequest(req);
  }

  public findRequestsByOwner(ownerId: string): ConsentRequest[] {
    const state = dbAdapter.getState();
    return state.consent_requests
      .filter((r) => r.owner_id === ownerId)
      .map((r) => this.enrichRequest(r));
  }

  public updateRequestStatus(id: string, status: ConsentRequestStatus): boolean {
    const state = dbAdapter.getState();
    const req = state.consent_requests.find((r) => r.id === id);
    if (req) {
      req.status = status;
      req.updated_at = new Date().toISOString();
      dbAdapter.saveState();
      return true;
    }
    return false;
  }

  private enrichRequest(req: ConsentRequest): ConsentRequest {
    const state = dbAdapter.getState();
    const fields = state.consent_request_fields
      .filter((f) => f.request_id === req.id)
      .map((f) => f.field_key);
    const docs = state.consent_request_documents
      .filter((d) => d.request_id === req.id)
      .map((d) => d.document_category);
    const app = state.applications.find((a) => a.id === req.application_id);

    return {
      ...req,
      requested_fields: fields,
      requested_document_categories: docs,
      application: app,
    };
  }

  // Consents
  public createConsent(
    consent: ConsentRecord,
    grantedFields: string[],
    grantedDocIds: string[]
  ): ConsentRecord {
    const state = dbAdapter.getState();
    state.consents.push(consent);

    grantedFields.forEach((f) => {
      state.consent_fields.push({
        id: `${consent.id}-f-${f}`,
        consent_id: consent.id,
        field_key: f,
      });
    });

    grantedDocIds.forEach((docId) => {
      state.consent_documents.push({
        id: `${consent.id}-d-${docId}`,
        consent_id: consent.id,
        document_id: docId,
      });
    });

    dbAdapter.saveState();
    return this.enrichConsent(consent);
  }

  public findConsentById(id: string): ConsentRecord | undefined {
    const state = dbAdapter.getState();
    const consent = state.consents.find((c) => c.id === id);
    if (!consent) return undefined;
    return this.enrichConsent(consent);
  }

  public findConsentByRequestId(requestId: string): ConsentRecord | undefined {
    const state = dbAdapter.getState();
    const consent = state.consents.find((c) => c.consent_request_id === requestId);
    if (!consent) return undefined;
    return this.enrichConsent(consent);
  }

  public findConsentsByOwner(ownerId: string): ConsentRecord[] {
    const state = dbAdapter.getState();
    return state.consents
      .filter((c) => c.owner_id === ownerId)
      .map((c) => this.enrichConsent(c))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public revokeConsent(id: string, ownerId: string): boolean {
    const state = dbAdapter.getState();
    const consent = state.consents.find((c) => c.id === id && c.owner_id === ownerId);
    if (consent) {
      consent.status = 'revoked';
      consent.revoked_at = new Date().toISOString();
      consent.updated_at = new Date().toISOString();
      dbAdapter.saveState();
      return true;
    }
    return false;
  }

  private enrichConsent(consent: ConsentRecord): ConsentRecord {
    const state = dbAdapter.getState();
    const fields = state.consent_fields
      .filter((f) => f.consent_id === consent.id)
      .map((f) => f.field_key);
    const docs = state.consent_documents
      .filter((d) => d.consent_id === consent.id)
      .map((d) => d.document_id);
    const app = state.applications.find((a) => a.id === consent.application_id);

    return {
      ...consent,
      granted_fields: fields,
      granted_document_ids: docs,
      application: app,
    };
  }
}

export const consentRepository = new ConsentRepository();
