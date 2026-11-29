import fs from 'fs';
import path from 'path';
import {
  UserProfile,
  VaultDocument,
  DemoApplication,
  ApplicationRequirement,
  ConsentRequest,
  ConsentRecord,
  AccessLogEntry,
} from '@unified-vault/shared';

export interface UserAccount {
  id: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface ConsentRequestFieldRecord {
  id: string;
  request_id: string;
  field_key: string;
}

export interface ConsentRequestDocumentRecord {
  id: string;
  request_id: string;
  document_category: string;
}

export interface ConsentFieldRecord {
  id: string;
  consent_id: string;
  field_key: string;
}

export interface ConsentDocumentRecord {
  id: string;
  consent_id: string;
  document_id: string;
}

export interface DatabaseState {
  users: UserAccount[];
  profiles: UserProfile[];
  documents: VaultDocument[];
  applications: DemoApplication[];
  application_requirements: ApplicationRequirement[];
  consent_requests: ConsentRequest[];
  consent_request_fields: ConsentRequestFieldRecord[];
  consent_request_documents: ConsentRequestDocumentRecord[];
  consents: ConsentRecord[];
  consent_fields: ConsentFieldRecord[];
  consent_documents: ConsentDocumentRecord[];
  access_logs: AccessLogEntry[];
}

export class DatabaseAdapter {
  private dbPath: string;
  private state: DatabaseState;

  constructor() {
    // Always use the workspace root data directory
    const dataDir = path.resolve(__dirname, '../../data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.dbPath = path.join(dataDir, 'db.json');
    this.state = this.loadState();
    this.seedDefaultData();
  }

  private loadState(): DatabaseState {
    if (fs.existsSync(this.dbPath)) {
      try {
        const raw = fs.readFileSync(this.dbPath, 'utf8');
        return JSON.parse(raw);
      } catch (e) {
        console.error('Error reading db.json, initializing fresh store', e);
      }
    }
    return {
      users: [],
      profiles: [],
      documents: [],
      applications: [],
      application_requirements: [],
      consent_requests: [],
      consent_request_fields: [],
      consent_request_documents: [],
      consents: [],
      consent_fields: [],
      consent_documents: [],
      access_logs: [],
    };
  }

  public saveState(): void {
    const tempPath = `${this.dbPath}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(this.state, null, 2), 'utf8');
    fs.renameSync(tempPath, this.dbPath);

    // Also mirror to workspace root data/db.json if separate
    try {
      const rootDbPath = path.resolve(process.cwd(), 'data/db.json');
      if (rootDbPath !== this.dbPath && fs.existsSync(path.dirname(rootDbPath))) {
        fs.writeFileSync(rootDbPath, JSON.stringify(this.state, null, 2), 'utf8');
      }
    } catch {}
  }

  public getState(): DatabaseState {
    return this.state;
  }

  private seedDefaultData(): void {
    if (this.state.applications.length === 0) {
      const scholarshipApp: DemoApplication = {
        id: 'a1111111-1111-1111-1111-111111111111',
        slug: 'state-merit-scholarship',
        name: 'State Higher Education Merit Scholarship 2026',
        description: 'Financial grant for meritorious students pursuing technical and professional undergraduate degrees.',
        recipient_label: 'Department of Higher Education',
        purpose: 'Eligibility evaluation, merit ranking verification, and financial assistance disbursement.',
        enabled: true,
        created_at: new Date().toISOString(),
      };

      const internshipApp: DemoApplication = {
        id: 'b2222222-2222-2222-2222-222222222222',
        slug: 'fintech-swe-internship',
        name: 'Apex FinTech Software Engineering Internship 2026',
        description: 'Summer engineering internship program focusing on high-frequency trading and secure distributed ledgers.',
        recipient_label: 'Apex Financial Technologies Global',
        purpose: 'Candidate screening, interview scheduling, and academic background verification.',
        enabled: true,
        created_at: new Date().toISOString(),
      };

      this.state.applications = [scholarshipApp, internshipApp];

      this.state.application_requirements = [
        // Scholarship profile requirements
        { id: 'req-s-1', application_id: scholarshipApp.id, requirement_type: 'profile_field', requirement_key: 'full_name', required: true },
        { id: 'req-s-2', application_id: scholarshipApp.id, requirement_type: 'profile_field', requirement_key: 'email', required: true },
        { id: 'req-s-3', application_id: scholarshipApp.id, requirement_type: 'profile_field', requirement_key: 'phone', required: true },
        { id: 'req-s-4', application_id: scholarshipApp.id, requirement_type: 'profile_field', requirement_key: 'institution', required: true },
        { id: 'req-s-5', application_id: scholarshipApp.id, requirement_type: 'profile_field', requirement_key: 'degree', required: true },
        { id: 'req-s-6', application_id: scholarshipApp.id, requirement_type: 'profile_field', requirement_key: 'branch', required: true },
        { id: 'req-s-7', application_id: scholarshipApp.id, requirement_type: 'profile_field', requirement_key: 'semester', required: true },
        // Scholarship document requirements
        { id: 'req-s-8', application_id: scholarshipApp.id, requirement_type: 'document_category', requirement_key: 'transcript', required: true },
        { id: 'req-s-9', application_id: scholarshipApp.id, requirement_type: 'document_category', requirement_key: 'income_certificate', required: true },
        { id: 'req-s-10', application_id: scholarshipApp.id, requirement_type: 'document_category', requirement_key: 'student_id', required: false },

        // Internship profile requirements
        { id: 'req-i-1', application_id: internshipApp.id, requirement_type: 'profile_field', requirement_key: 'full_name', required: true },
        { id: 'req-i-2', application_id: internshipApp.id, requirement_type: 'profile_field', requirement_key: 'email', required: true },
        { id: 'req-i-3', application_id: internshipApp.id, requirement_type: 'profile_field', requirement_key: 'phone', required: true },
        { id: 'req-i-4', application_id: internshipApp.id, requirement_type: 'profile_field', requirement_key: 'institution', required: true },
        { id: 'req-i-5', application_id: internshipApp.id, requirement_type: 'profile_field', requirement_key: 'degree', required: true },
        { id: 'req-i-6', application_id: internshipApp.id, requirement_type: 'profile_field', requirement_key: 'branch', required: true },
        // Internship document requirements
        { id: 'req-i-7', application_id: internshipApp.id, requirement_type: 'document_category', requirement_key: 'resume', required: true },
        { id: 'req-i-8', application_id: internshipApp.id, requirement_type: 'document_category', requirement_key: 'transcript', required: true },
      ];

      this.saveState();
    }
  }
}

export const dbAdapter = new DatabaseAdapter();
