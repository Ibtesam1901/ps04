import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { v4 as uuidv4 } from 'uuid';
import {
  ScholarshipApplication,
  ReceivedIdentityData,
  ReceivedDocument,
  RevocationEventRecord,
  RecipientAccessLog,
} from '@unified-vault/shared';
import { config } from '../config';

export interface RecipientDbState {
  scholarship_applications: ScholarshipApplication[];
  received_identity_data: ReceivedIdentityData[];
  received_documents: ReceivedDocument[];
  revocation_events: RevocationEventRecord[];
  recipient_access_logs: RecipientAccessLog[];
}

export class RecipientDatabaseAdapter {
  private client: SupabaseClient | null = null;
  public isCloudAvailable: boolean = false;
  private dbPath: string;
  private state: RecipientDbState;

  constructor() {
    const dataDir = path.resolve(__dirname, '../../data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.dbPath = path.join(dataDir, 'recipient_db.json');
    this.state = this.loadState();

    if (config.supabaseUrl && (config.supabaseServiceRoleKey || config.supabaseAnonKey)) {
      const key = config.supabaseServiceRoleKey || config.supabaseAnonKey;
      try {
        this.client = createClient(config.supabaseUrl, key, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        this.isCloudAvailable = true;
        console.log('[RECIPIENT DB]: Connected to separate Recipient Supabase project:', config.supabaseUrl);
      } catch (err) {
        console.warn('[RECIPIENT DB]: Cloud DB connection error, using local fallback:', err);
        this.client = null;
        this.isCloudAvailable = false;
      }
    } else {
      console.log('[RECIPIENT DB]: Running on independent local recipient database.');
    }
  }

  private loadState(): RecipientDbState {
    if (fs.existsSync(this.dbPath)) {
      try {
        const raw = fs.readFileSync(this.dbPath, 'utf8');
        return JSON.parse(raw);
      } catch (e) {
        console.error('[RECIPIENT DB]: Error reading recipient_db.json, reinitializing', e);
      }
    }
    return {
      scholarship_applications: [],
      received_identity_data: [],
      received_documents: [],
      revocation_events: [],
      recipient_access_logs: [],
    };
  }

  private saveState(): void {
    const tempPath = `${this.dbPath}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(this.state, null, 2), 'utf8');
    fs.renameSync(tempPath, this.dbPath);
  }

  public getClient(): SupabaseClient | null {
    return this.client;
  }

  // --- Applications ---

  public async createOrGetApplication(
    applicantReference: string,
    scholarshipName: string,
    consentId?: string
  ): Promise<ScholarshipApplication> {
    const now = new Date().toISOString();

    if (this.isCloudAvailable && this.client) {
      try {
        const { data, error } = await this.client
          .from('scholarship_applications')
          .select('*')
          .eq('applicant_reference', applicantReference)
          .maybeSingle();

        if (!error && data) {
          if (consentId && data.consent_id !== consentId) {
            await this.client
              .from('scholarship_applications')
              .update({ consent_id: consentId, updated_at: now })
              .eq('id', data.id);
            data.consent_id = consentId;
          }
          return data as ScholarshipApplication;
        }

        const newApp: ScholarshipApplication = {
          id: uuidv4(),
          applicant_reference: applicantReference,
          scholarship_name: scholarshipName,
          consent_id: consentId || null,
          application_status: 'draft',
          created_at: now,
          updated_at: now,
        };

        const { data: created, error: insErr } = await this.client
          .from('scholarship_applications')
          .insert(newApp)
          .select()
          .single();

        if (!insErr && created) {
          this.syncLocalApp(created as ScholarshipApplication);
          return created as ScholarshipApplication;
        }
      } catch (err: any) {
        console.warn('[RECIPIENT DB]: Cloud app error, fallback:', err.message);
      }
    }

    // Local fallback
    let existing = this.state.scholarship_applications.find(
      (a) => a.applicant_reference === applicantReference
    );
    if (existing) {
      if (consentId) existing.consent_id = consentId;
      existing.updated_at = now;
      this.saveState();
      return existing;
    }

    const app: ScholarshipApplication = {
      id: uuidv4(),
      applicant_reference: applicantReference,
      scholarship_name: scholarshipName,
      consent_id: consentId || null,
      application_status: 'draft',
      created_at: now,
      updated_at: now,
    };
    this.state.scholarship_applications.push(app);
    this.saveState();
    return app;
  }

  public async getApplication(id: string): Promise<ScholarshipApplication | undefined> {
    if (this.isCloudAvailable && this.client) {
      try {
        const { data, error } = await this.client
          .from('scholarship_applications')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        if (!error && data) return data as ScholarshipApplication;
      } catch (err: any) {
        console.warn('[RECIPIENT DB]: Cloud getApplication fallback:', err.message);
      }
    }
    return this.state.scholarship_applications.find((a) => a.id === id);
  }

  public async listApplications(): Promise<ScholarshipApplication[]> {
    if (this.isCloudAvailable && this.client) {
      try {
        const { data, error } = await this.client
          .from('scholarship_applications')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && data) return data as ScholarshipApplication[];
      } catch (err: any) {
        console.warn('[RECIPIENT DB]: Cloud listApplications fallback:', err.message);
      }
    }
    return this.state.scholarship_applications;
  }

  public async updateApplicationStatus(
    id: string,
    status: ScholarshipApplication['application_status']
  ): Promise<void> {
    const now = new Date().toISOString();
    if (this.isCloudAvailable && this.client) {
      try {
        await this.client
          .from('scholarship_applications')
          .update({ application_status: status, updated_at: now })
          .eq('id', id);
      } catch (err: any) {
        console.warn('[RECIPIENT DB]: Cloud updateApplicationStatus fallback:', err.message);
      }
    }

    const app = this.state.scholarship_applications.find((a) => a.id === id);
    if (app) {
      app.application_status = status;
      app.updated_at = now;
      this.saveState();
    }
  }

  // --- Received Identity Data ---

  public async saveIdentityData(
    applicationId: string,
    consentId: string,
    recipientId: string,
    fields: Record<string, string>
  ): Promise<ReceivedIdentityData[]> {
    const now = new Date().toISOString();
    const records: ReceivedIdentityData[] = Object.entries(fields)
      .filter(([k, v]) => k !== 'id' && v !== null && v !== undefined)
      .map(([fieldName, fieldValue]) => ({
        id: uuidv4(),
        application_id: applicationId,
        consent_id: consentId,
        recipient_id: recipientId,
        field_name: fieldName,
        field_value: String(fieldValue),
        received_at: now,
      }));

    if (this.isCloudAvailable && this.client && records.length > 0) {
      try {
        await this.client.from('received_identity_data').upsert(records, {
          onConflict: 'application_id,field_name',
        });
      } catch (err: any) {
        console.warn('[RECIPIENT DB]: Cloud saveIdentityData error:', err.message);
      }
    }

    // Local sync
    records.forEach((rec) => {
      const idx = this.state.received_identity_data.findIndex(
        (d) => d.application_id === rec.application_id && d.field_name === rec.field_name
      );
      if (idx >= 0) {
        this.state.received_identity_data[idx] = rec;
      } else {
        this.state.received_identity_data.push(rec);
      }
    });
    this.saveState();

    return records;
  }

  public async getIdentityData(applicationId: string): Promise<Record<string, string>> {
    if (this.isCloudAvailable && this.client) {
      try {
        const { data, error } = await this.client
          .from('received_identity_data')
          .select('field_name, field_value')
          .eq('application_id', applicationId);

        if (!error && data) {
          const map: Record<string, string> = {};
          data.forEach((r: any) => { map[r.field_name] = r.field_value; });
          return map;
        }
      } catch (err: any) {
        console.warn('[RECIPIENT DB]: Cloud getIdentityData fallback:', err.message);
      }
    }

    const map: Record<string, string> = {};
    this.state.received_identity_data
      .filter((d) => d.application_id === applicationId)
      .forEach((d) => { map[d.field_name] = d.field_value; });
    return map;
  }

  // --- Received Documents ---

  public async saveDocument(doc: ReceivedDocument): Promise<ReceivedDocument> {
    if (this.isCloudAvailable && this.client) {
      try {
        await this.client.from('received_documents').insert(doc);
      } catch (err: any) {
        console.warn('[RECIPIENT DB]: Cloud saveDocument error:', err.message);
      }
    }

    const idx = this.state.received_documents.findIndex((d) => d.id === doc.id);
    if (idx >= 0) {
      this.state.received_documents[idx] = doc;
    } else {
      this.state.received_documents.push(doc);
    }
    this.saveState();
    return doc;
  }

  public async getDocuments(applicationId: string): Promise<ReceivedDocument[]> {
    if (this.isCloudAvailable && this.client) {
      try {
        const { data, error } = await this.client
          .from('received_documents')
          .select('*')
          .eq('application_id', applicationId);

        if (!error && data) return data as ReceivedDocument[];
      } catch (err: any) {
        console.warn('[RECIPIENT DB]: Cloud getDocuments fallback:', err.message);
      }
    }

    return this.state.received_documents.filter((d) => d.application_id === applicationId);
  }

  public async getDocumentById(id: string): Promise<ReceivedDocument | undefined> {
    if (this.isCloudAvailable && this.client) {
      try {
        const { data, error } = await this.client
          .from('received_documents')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        if (!error && data) return data as ReceivedDocument;
      } catch (err: any) {
        console.warn('[RECIPIENT DB]: Cloud getDocumentById fallback:', err.message);
      }
    }

    return this.state.received_documents.find((d) => d.id === id);
  }

  public async getDocumentsByConsentId(consentId: string): Promise<ReceivedDocument[]> {
    if (this.isCloudAvailable && this.client) {
      try {
        const { data, error } = await this.client
          .from('received_documents')
          .select('*')
          .eq('consent_id', consentId);

        if (!error && data) return data as ReceivedDocument[];
      } catch (err: any) {
        console.warn('[RECIPIENT DB]: Cloud getDocumentsByConsentId fallback:', err.message);
      }
    }

    return this.state.received_documents.filter((d) => d.consent_id === consentId);
  }

  // --- Deletion & Purging ---

  public async deleteConsentData(consentId: string): Promise<{
    identityFieldsDeleted: number;
    documentsDeleted: number;
    applicationsInvalidated: number;
  }> {
    const now = new Date().toISOString();
    let idCount = 0;
    let docCount = 0;
    let appCount = 0;

    // 1. Cloud Deletion
    if (this.isCloudAvailable && this.client) {
      try {
        const { count: cId } = await this.client
          .from('received_identity_data')
          .delete({ count: 'exact' })
          .eq('consent_id', consentId);
        idCount = cId || 0;

        const { count: cDoc } = await this.client
          .from('received_documents')
          .delete({ count: 'exact' })
          .eq('consent_id', consentId);
        docCount = cDoc || 0;

        const { count: cApp } = await this.client
          .from('scholarship_applications')
          .update({
            application_status: 'consent_revoked_invalidated',
            updated_at: now,
          }, { count: 'exact' })
          .eq('consent_id', consentId);
        appCount = cApp || 0;
      } catch (err: any) {
        console.warn('[RECIPIENT DB]: Cloud deleteConsentData error:', err.message);
      }
    }

    // 2. Local Deletion
    const initIdLen = this.state.received_identity_data.length;
    this.state.received_identity_data = this.state.received_identity_data.filter(
      (d) => d.consent_id !== consentId
    );
    if (!idCount) idCount = initIdLen - this.state.received_identity_data.length;

    const initDocLen = this.state.received_documents.length;
    this.state.received_documents = this.state.received_documents.filter(
      (d) => d.consent_id !== consentId
    );
    if (!docCount) docCount = initDocLen - this.state.received_documents.length;

    let localAppCount = 0;
    this.state.scholarship_applications.forEach((app) => {
      if (app.consent_id === consentId) {
        app.application_status = 'consent_revoked_invalidated';
        app.updated_at = now;
        localAppCount++;
      }
    });
    if (!appCount) appCount = localAppCount;

    this.saveState();

    return {
      identityFieldsDeleted: idCount,
      documentsDeleted: docCount,
      applicationsInvalidated: appCount,
    };
  }

  // --- Revocation Events (Audit) ---

  public async isEventProcessed(eventId: string): Promise<boolean> {
    if (this.isCloudAvailable && this.client) {
      try {
        const { data, error } = await this.client
          .from('revocation_events')
          .select('id')
          .eq('event_id', eventId)
          .maybeSingle();

        if (!error && data) return true;
      } catch (err: any) {
        console.warn('[RECIPIENT DB]: Cloud isEventProcessed fallback:', err.message);
      }
    }
    return this.state.revocation_events.some((e) => e.event_id === eventId);
  }

  public async recordRevocationEvent(event: RevocationEventRecord): Promise<void> {
    if (this.isCloudAvailable && this.client) {
      try {
        await this.client.from('revocation_events').insert(event);
      } catch (err: any) {
        console.warn('[RECIPIENT DB]: Cloud recordRevocationEvent error:', err.message);
      }
    }

    this.state.revocation_events.push(event);
    this.saveState();
  }

  public async getRevocationEvent(consentId: string): Promise<RevocationEventRecord | undefined> {
    if (this.isCloudAvailable && this.client) {
      try {
        const { data, error } = await this.client
          .from('revocation_events')
          .select('*')
          .eq('consent_id', consentId)
          .order('processed_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!error && data) return data as RevocationEventRecord;
      } catch (err: any) {
        console.warn('[RECIPIENT DB]: Cloud getRevocationEvent fallback:', err.message);
      }
    }

    return this.state.revocation_events
      .slice()
      .reverse()
      .find((e) => e.consent_id === consentId);
  }

  // --- Access Logs ---

  public async logAccess(entry: RecipientAccessLog): Promise<void> {
    if (this.isCloudAvailable && this.client) {
      try {
        await this.client.from('recipient_access_logs').insert(entry);
      } catch (err: any) {
        console.warn('[RECIPIENT DB]: Cloud logAccess error:', err.message);
      }
    }

    this.state.recipient_access_logs.push(entry);
    this.saveState();
  }

  private syncLocalApp(app: ScholarshipApplication) {
    const idx = this.state.scholarship_applications.findIndex((a) => a.id === app.id);
    if (idx >= 0) this.state.scholarship_applications[idx] = app;
    else this.state.scholarship_applications.push(app);
    this.saveState();
  }
}

export const recipientDb = new RecipientDatabaseAdapter();
