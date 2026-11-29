import { dbAdapter } from '../adapters/databaseAdapter';
import { supabaseAdapter } from '../adapters/supabaseAdapter';
import {
  ConsentRequest,
  ConsentRecord,
  ConsentStatus,
  ConsentRequestStatus,
  RecipientDeletionStatus,
} from '@unified-vault/shared';

export class ConsentRepository {
  // Consent Requests
  public async createRequest(
    request: ConsentRequest,
    fields: string[],
    categories: string[]
  ): Promise<ConsentRequest> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        await client.from('consent_requests').insert({
          id: request.id,
          owner_id: request.owner_id,
          application_id: request.application_id,
          recipient_id: request.recipient_id,
          purpose: request.purpose,
          status: request.status,
          callback_url: request.callback_url || null,
          created_at: request.created_at,
          updated_at: request.updated_at,
        });

        if (fields.length > 0) {
          const fieldRows = fields.map((f) => ({
            request_id: request.id,
            field_key: f,
          }));
          await client.from('consent_request_fields').insert(fieldRows);
        }

        if (categories.length > 0) {
          const docRows = categories.map((cat) => ({
            request_id: request.id,
            document_category: cat,
          }));
          await client.from('consent_request_documents').insert(docRows);
        }
      } catch (err: any) {
        console.warn('[SUPABASE CONSENT_REPO] Network error during createRequest:', err.message);
      }
    }

    // Keep local store synchronized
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

  public async updateRequestOwner(requestId: string, newOwnerId: string): Promise<void> {
    const now = new Date().toISOString();

    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { error, count } = await client
          .from('consent_requests')
          .update({ owner_id: newOwnerId, updated_at: now }, { count: 'exact' })
          .eq('id', requestId);

        // If not in Supabase yet (e.g. from local store), upsert the request along with fields & docs
        if (!error && (!count || count === 0)) {
          const state = dbAdapter.getState();
          const localReq = state.consent_requests.find((r) => r.id === requestId);
          if (localReq) {
            await client.from('consent_requests').upsert({
              id: localReq.id,
              owner_id: newOwnerId,
              application_id: localReq.application_id,
              recipient_id: localReq.recipient_id,
              purpose: localReq.purpose,
              status: localReq.status,
              callback_url: localReq.callback_url || null,
              created_at: localReq.created_at,
              updated_at: now,
            });

            const fields = state.consent_request_fields.filter((f) => f.request_id === requestId);
            if (fields.length > 0) {
              await client.from('consent_request_fields').upsert(
                fields.map((f) => ({ request_id: requestId, field_key: f.field_key }))
              );
            }
            const docs = state.consent_request_documents.filter((d) => d.request_id === requestId);
            if (docs.length > 0) {
              await client.from('consent_request_documents').upsert(
                docs.map((d) => ({ request_id: requestId, document_category: d.document_category }))
              );
            }
          }
        }
      } catch (err: any) {
        console.warn('[SUPABASE CONSENT_REPO] updateRequestOwner error:', err.message);
      }
    }

    const state = dbAdapter.getState();
    const req = state.consent_requests.find((r) => r.id === requestId);
    if (req) {
      req.owner_id = newOwnerId;
      req.updated_at = now;
      dbAdapter.saveState();
    }
  }

  public async findRequestById(id: string): Promise<ConsentRequest | undefined> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { data: req, error } = await client
          .from('consent_requests')
          .select(`
            *,
            application:applications(*),
            fields:consent_request_fields(field_key),
            docs:consent_request_documents(document_category)
          `)
          .eq('id', id)
          .maybeSingle();

        if (!error && req) {
          return {
            id: req.id,
            owner_id: req.owner_id,
            application_id: req.application_id,
            recipient_id: req.recipient_id,
            purpose: req.purpose,
            status: req.status,
            callback_url: req.callback_url,
            created_at: req.created_at,
            updated_at: req.updated_at,
            requested_fields: (req.fields || []).map((f: any) => f.field_key),
            requested_document_categories: (req.docs || []).map((d: any) => d.document_category),
            application: req.application || undefined,
          };
        }
      } catch (err: any) {
        console.warn('[SUPABASE CONSENT_REPO] findRequestById fallback:', err.message);
      }
    }

    const state = dbAdapter.getState();
    const req = state.consent_requests.find((r) => r.id === id);
    if (!req) return undefined;
    return this.enrichRequest(req);
  }

  public async findRequestsByOwner(ownerId: string): Promise<ConsentRequest[]> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { data, error } = await client
          .from('consent_requests')
          .select(`
            *,
            application:applications(*),
            fields:consent_request_fields(field_key),
            docs:consent_request_documents(document_category)
          `)
          .eq('owner_id', ownerId)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('[SUPABASE CONSENT_REPO] findConsentsByOwner query error:', error.message);
        } else if (data) {
          return data.map((req: any) => ({
            id: req.id,
            owner_id: req.owner_id,
            application_id: req.application_id,
            recipient_id: req.recipient_id,
            purpose: req.purpose,
            status: req.status,
            callback_url: req.callback_url,
            created_at: req.created_at,
            updated_at: req.updated_at,
            requested_fields: (req.fields || []).map((f: any) => f.field_key),
            requested_document_categories: (req.docs || []).map((d: any) => d.document_category),
            application: req.application || undefined,
          }));
        }
      } catch (err: any) {
        console.warn('[SUPABASE CONSENT_REPO] findRequestsByOwner fallback:', err.message);
      }
    }

    const state = dbAdapter.getState();
    return state.consent_requests
      .filter((r) => r.owner_id === ownerId)
      .map((r) => this.enrichRequest(r));
  }

  public async updateRequestStatus(id: string, status: ConsentRequestStatus): Promise<boolean> {
    const now = new Date().toISOString();
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        await client
          .from('consent_requests')
          .update({ status, updated_at: now })
          .eq('id', id);
      } catch (err: any) {
        console.warn('[SUPABASE CONSENT_REPO] updateRequestStatus fallback:', err.message);
      }
    }

    const state = dbAdapter.getState();
    const req = state.consent_requests.find((r) => r.id === id);
    if (req) {
      req.status = status;
      req.updated_at = now;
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

  // Consents (Granted Records)
  public async createConsent(
    consent: ConsentRecord,
    grantedFields: string[],
    grantedDocIds: string[]
  ): Promise<ConsentRecord> {
    const consentToSave: ConsentRecord = {
      ...consent,
      recipient_deletion_status: consent.recipient_deletion_status || 'none',
      deletion_attempts: consent.deletion_attempts || 0,
      deletion_requested_at: consent.deletion_requested_at || null,
      deletion_confirmed_at: consent.deletion_confirmed_at || null,
      deletion_last_error: consent.deletion_last_error || null,
    };

    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { error: insConsentErr } = await client.from('consents').insert({
          id: consentToSave.id,
          owner_id: consentToSave.owner_id,
          application_id: consentToSave.application_id,
          recipient_id: consentToSave.recipient_id,
          consent_request_id: consentToSave.consent_request_id,
          purpose: consentToSave.purpose,
          status: consentToSave.status,
          granted_at: consentToSave.granted_at,
          expires_at: consentToSave.expires_at || null,
          revoked_at: consentToSave.revoked_at || null,
          created_at: consentToSave.created_at,
          updated_at: consentToSave.updated_at,
          recipient_deletion_status: consentToSave.recipient_deletion_status,
          deletion_requested_at: consentToSave.deletion_requested_at,
          deletion_confirmed_at: consentToSave.deletion_confirmed_at,
          deletion_attempts: consentToSave.deletion_attempts,
          deletion_last_error: consentToSave.deletion_last_error,
        });
        if (insConsentErr) {
          console.error('[SUPABASE CONSENT_REPO] createConsent insert error:', insConsentErr.message);
        }

        if (grantedFields.length > 0) {
          const fieldRows = grantedFields.map((f) => ({
            consent_id: consentToSave.id,
            field_key: f,
          }));
          await client.from('consent_fields').insert(fieldRows);
        }

        if (grantedDocIds.length > 0) {
          const docRows = grantedDocIds.map((docId) => ({
            consent_id: consentToSave.id,
            document_id: docId,
          }));
          await client.from('consent_documents').insert(docRows);
        }
      } catch (err: any) {
        console.warn('[SUPABASE CONSENT_REPO] Network error during createConsent:', err.message);
      }
    }

    // Keep local store synchronized
    const state = dbAdapter.getState();
    state.consents.push(consentToSave);

    grantedFields.forEach((f) => {
      state.consent_fields.push({
        id: `${consentToSave.id}-f-${f}`,
        consent_id: consentToSave.id,
        field_key: f,
      });
    });

    grantedDocIds.forEach((docId) => {
      state.consent_documents.push({
        id: `${consentToSave.id}-d-${docId}`,
        consent_id: consentToSave.id,
        document_id: docId,
      });
    });

    dbAdapter.saveState();
    return this.enrichConsent(consentToSave);
  }

  public async findConsentById(id: string): Promise<ConsentRecord | undefined> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { data: c, error } = await client
          .from('consents')
          .select(`
            *,
            application:applications(*),
            fields:consent_fields(field_key),
            docs:consent_documents(document_id)
          `)
          .eq('id', id)
          .maybeSingle();

        if (!error && c) {
          return {
            id: c.id,
            owner_id: c.owner_id,
            application_id: c.application_id,
            recipient_id: c.recipient_id,
            consent_request_id: c.consent_request_id,
            purpose: c.purpose,
            status: c.status,
            granted_at: c.granted_at,
            expires_at: c.expires_at,
            revoked_at: c.revoked_at,
            created_at: c.created_at,
            updated_at: c.updated_at,
            granted_fields: (c.fields || []).map((f: any) => f.field_key),
            granted_document_ids: (c.docs || []).map((d: any) => d.document_id),
            application: c.application || undefined,
            recipient_deletion_status: c.recipient_deletion_status || 'none',
            deletion_requested_at: c.deletion_requested_at || null,
            deletion_confirmed_at: c.deletion_confirmed_at || null,
            deletion_attempts: c.deletion_attempts || 0,
            deletion_last_error: c.deletion_last_error || null,
          };
        }
      } catch (err: any) {
        console.warn('[SUPABASE CONSENT_REPO] findConsentById fallback:', err.message);
      }
    }

    const state = dbAdapter.getState();
    const consent = state.consents.find((c) => c.id === id);
    if (!consent) return undefined;
    return this.enrichConsent(consent);
  }

  public async findConsentByRequestId(requestId: string): Promise<ConsentRecord | undefined> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { data: c, error } = await client
          .from('consents')
          .select(`
            *,
            application:applications(*),
            fields:consent_fields(field_key),
            docs:consent_documents(document_id)
          `)
          .eq('consent_request_id', requestId)
          .maybeSingle();

        if (!error && c) {
          return {
            id: c.id,
            owner_id: c.owner_id,
            application_id: c.application_id,
            recipient_id: c.recipient_id,
            consent_request_id: c.consent_request_id,
            purpose: c.purpose,
            status: c.status,
            granted_at: c.granted_at,
            expires_at: c.expires_at,
            revoked_at: c.revoked_at,
            created_at: c.created_at,
            updated_at: c.updated_at,
            granted_fields: (c.fields || []).map((f: any) => f.field_key),
            granted_document_ids: (c.docs || []).map((d: any) => d.document_id),
            application: c.application || undefined,
            recipient_deletion_status: c.recipient_deletion_status || 'none',
            deletion_requested_at: c.deletion_requested_at || null,
            deletion_confirmed_at: c.deletion_confirmed_at || null,
            deletion_attempts: c.deletion_attempts || 0,
            deletion_last_error: c.deletion_last_error || null,
          };
        }
      } catch (err: any) {
        console.warn('[SUPABASE CONSENT_REPO] findConsentByRequestId fallback:', err.message);
      }
    }

    const state = dbAdapter.getState();
    const consent = state.consents.find((c) => c.consent_request_id === requestId);
    if (!consent) return undefined;
    return this.enrichConsent(consent);
  }

  public async findConsentsByOwner(ownerId: string): Promise<ConsentRecord[]> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { data, error } = await client
          .from('consents')
          .select(`
            *,
            application:applications(*),
            fields:consent_fields(field_key),
            docs:consent_documents(document_id)
          `)
          .eq('owner_id', ownerId)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('[SUPABASE CONSENT_REPO] findConsentsByOwner query error:', error.message);
        } else if (data && data.length > 0) {
          return data.map((c: any) => ({
            id: c.id,
            owner_id: c.owner_id,
            application_id: c.application_id,
            recipient_id: c.recipient_id,
            consent_request_id: c.consent_request_id,
            purpose: c.purpose,
            status: c.status,
            granted_at: c.granted_at,
            expires_at: c.expires_at,
            revoked_at: c.revoked_at,
            created_at: c.created_at,
            updated_at: c.updated_at,
            granted_fields: (c.fields || []).map((f: any) => f.field_key),
            granted_document_ids: (c.docs || []).map((d: any) => d.document_id),
            application: c.application || undefined,
            recipient_deletion_status: c.recipient_deletion_status || 'none',
            deletion_requested_at: c.deletion_requested_at || null,
            deletion_confirmed_at: c.deletion_confirmed_at || null,
            deletion_attempts: c.deletion_attempts || 0,
            deletion_last_error: c.deletion_last_error || null,
          }));
        }
      } catch (err: any) {
        console.warn('[SUPABASE CONSENT_REPO] findConsentsByOwner fallback:', err.message);
      }
    }

    const state = dbAdapter.getState();
    return state.consents
      .filter((c) => c.owner_id === ownerId)
      .map((c) => this.enrichConsent(c))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public async revokeConsent(id: string, ownerId: string): Promise<boolean> {
    const now = new Date().toISOString();
    let updatedInSupabase = false;

    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { error, count } = await client
          .from('consents')
          .update({
            status: 'revoked',
            revoked_at: now,
            updated_at: now,
            recipient_deletion_status: 'pending',
            deletion_requested_at: now,
            deletion_attempts: 0,
            deletion_last_error: null,
          }, { count: 'exact' })
          .eq('id', id)
          .eq('owner_id', ownerId);

        if (!error && count && count > 0) {
          updatedInSupabase = true;
        }
      } catch (err: any) {
        console.warn('[SUPABASE CONSENT_REPO] revokeConsent error:', err.message);
      }
    }

    const state = dbAdapter.getState();
    const consent = state.consents.find((c) => c.id === id && c.owner_id === ownerId);
    if (consent) {
      consent.status = 'revoked';
      consent.revoked_at = now;
      consent.updated_at = now;
      consent.recipient_deletion_status = 'pending';
      consent.deletion_requested_at = now;
      consent.deletion_attempts = 0;
      consent.deletion_last_error = null;
      dbAdapter.saveState();
      return true;
    }
    return updatedInSupabase;
  }

  public async updateRecipientDeletionStatus(
    id: string,
    status: RecipientDeletionStatus,
    confirmedAt: string | null = null,
    attempts: number = 1,
    error: string | null = null
  ): Promise<void> {
    const now = new Date().toISOString();
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        await client
          .from('consents')
          .update({
            recipient_deletion_status: status,
            deletion_confirmed_at: confirmedAt,
            deletion_attempts: attempts,
            deletion_last_error: error,
            updated_at: now,
          })
          .eq('id', id);
      } catch (err: any) {
        console.warn('[SUPABASE CONSENT_REPO] updateRecipientDeletionStatus error:', err.message);
      }
    }

    const state = dbAdapter.getState();
    const consent = state.consents.find((c) => c.id === id);
    if (consent) {
      consent.recipient_deletion_status = status;
      consent.deletion_confirmed_at = confirmedAt;
      consent.deletion_attempts = attempts;
      consent.deletion_last_error = error;
      consent.updated_at = now;
      dbAdapter.saveState();
    }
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
      recipient_deletion_status: consent.recipient_deletion_status || 'none',
      deletion_requested_at: consent.deletion_requested_at || null,
      deletion_confirmed_at: consent.deletion_confirmed_at || null,
      deletion_attempts: consent.deletion_attempts || 0,
      deletion_last_error: consent.deletion_last_error || null,
      granted_fields: fields,
      granted_document_ids: docs,
      application: app,
    };
  }
}

export const consentRepository = new ConsentRepository();
