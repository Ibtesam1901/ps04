import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { ingestionService } from '../services/ingestionService';
import { recipientDb } from '../adapters/recipientDatabaseAdapter';
import { recipientStorage } from '../adapters/recipientStorageAdapter';

export class ScholarshipController {
  public async importUiv(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { consent_id, applicant_ref } = req.body;
      if (!consent_id) {
        res.status(400).json({ error: { message: 'consent_id is required' } });
        return;
      }

      const result = await ingestionService.importFromUiv(consent_id, applicant_ref);
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  }

  public async submitApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { application_id, applicant_ref, scholarship_name, consent_id, form_data } = req.body;

      let app: any;
      if (application_id) {
        app = await recipientDb.getApplication(application_id);
      } else if (consent_id) {
        const apps = await recipientDb.listApplications();
        app = apps.find((a) => a.consent_id === consent_id);
      }

      if (!app) {
        // Create new application record
        const ref = applicant_ref || `NSP-2026-${Math.floor(10000 + Math.random() * 90000)}`;
        app = await recipientDb.createOrGetApplication(
          ref,
          scholarship_name || 'State Higher Education Merit Scholarship 2026',
          consent_id || null
        );
      }

      // Update status to submitted
      await recipientDb.updateApplicationStatus(app.id, 'submitted');

      // If form_data provided and no identity data saved yet, persist form fields
      if (form_data && typeof form_data === 'object') {
        await recipientDb.saveIdentityData(
          app.id,
          consent_id || '00000000-0000-0000-0000-000000000000',
          'state-merit-scholarship',
          {
            full_name: form_data.fullName,
            email: form_data.email,
            phone: form_data.phone,
            institution: form_data.institution,
            degree: form_data.degree,
            branch: form_data.branch,
            semester: form_data.semester,
            category: form_data.category,
          }
        );
      }

      // Log access audit
      await recipientDb.logAccess({
        id: uuidv4(),
        application_id: app.id,
        consent_id: consent_id || null,
        action: 'application_submitted',
        status: 'success',
        timestamp: new Date().toISOString(),
        details: { applicant_reference: app.applicant_reference },
      });

      const updated = await recipientDb.getApplication(app.id);

      res.status(200).json({
        data: {
          application: updated || app,
          applicant_reference: app.applicant_reference,
          message: 'Scholarship application successfully submitted to recipient database',
        },
      });
    } catch (err) {
      next(err);
    }
  }

  public async getApplicationData(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { consent_id, application_id } = req.query as { consent_id?: string; application_id?: string };

      let app: any;
      if (application_id) {
        app = await recipientDb.getApplication(application_id);
      } else if (consent_id) {
        const apps = await recipientDb.listApplications();
        app = apps.find((a) => a.consent_id === consent_id);
      }

      if (!app) {
        res.status(404).json({ error: { message: 'Application not found' } });
        return;
      }

      const identityData = await recipientDb.getIdentityData(app.id);
      const documents = await recipientDb.getDocuments(app.id);
      const revocation = app.consent_id ? await recipientDb.getRevocationEvent(app.consent_id) : null;

      res.status(200).json({
        data: {
          application: app,
          identityData,
          documents,
          revocation: revocation || null,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  public async downloadDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { docId } = req.params;
      const doc = await recipientDb.getDocumentById(docId);

      if (!doc) {
        res.status(404).json({ error: { message: 'Document not found in recipient database' } });
        return;
      }

      const result = await recipientStorage.getDocumentStream(doc.storage_path);
      if (!result) {
        res.status(404).json({ error: { message: 'Document file not found in recipient storage' } });
        return;
      }

      res.setHeader('Content-Type', doc.mime_type || 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${doc.document_name}"`);
      result.stream.pipe(res);
    } catch (err) {
      next(err);
    }
  }

  public async checkRevocationStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { consentId } = req.params;
      const event = await recipientDb.getRevocationEvent(consentId);
      
      const apps = await recipientDb.listApplications();
      const matchingApp = apps.find((a) => a.consent_id === consentId);
      let identityDataCount = 0;
      let documentsCount = 0;
      if (matchingApp) {
        const idData = await recipientDb.getIdentityData(matchingApp.id);
        const docs = await recipientDb.getDocuments(matchingApp.id);
        identityDataCount = Object.keys(idData || {}).length;
        documentsCount = (docs || []).length;
      }
      const isPurged = !!event && identityDataCount === 0 && documentsCount === 0;

      res.status(200).json({
        data: {
          consent_id: consentId,
          is_revoked: !!event,
          purged: isPurged,
          remaining_identity_records: identityDataCount,
          remaining_documents: documentsCount,
          revocation_event: event || null,
        },
      });
    } catch (err) {
      next(err);
    }
  }
}

export const scholarshipController = new ScholarshipController();
