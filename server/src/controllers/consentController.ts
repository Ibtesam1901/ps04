import { Request, Response, NextFunction } from 'express';
import { consentService } from '../services/consentService';
import { AuthenticatedRequest } from '../types';

export class ConsentController {
  public async createRequest(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { application_id, recipient_id, purpose, requested_fields, requested_document_categories, callback_url } = req.body;
      const owner_id = req.user ? req.user.id : (req.body.owner_id || '11111111-1111-1111-1111-111111111111');

      if (!application_id || !recipient_id || !purpose) {
        res.status(400).json({
          error: { code: 'VALIDATION_ERROR', message: 'application_id, recipient_id, and purpose are required' },
        });
        return;
      }

      const request = await consentService.createRequest(
        owner_id,
        application_id,
        recipient_id,
        purpose,
        requested_fields || [],
        requested_document_categories || [],
        callback_url
      );

      res.status(201).json({
        data: { request },
      });
    } catch (err) {
      next(err);
    }
  }

  public async getRequestStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const request = await consentService.getRequestPublic(id);
      
      // If granted, also look up the corresponding active consent ID
      let consentId: string | null = null;
      if (request.status === 'granted') {
        const consent = await consentService.getConsentByRequestId(id);
        if (consent) {
          consentId = consent.id;
        }
      }

      res.status(200).json({
        data: {
          request_id: request.id,
          status: request.status,
          recipient_id: request.recipient_id,
          application_id: request.application_id,
          consent_id: consentId,
          callback_url: request.callback_url,
          updated_at: request.updated_at,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  public async getRequest(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const request = await consentService.getRequest(id, req.user!.id);
      res.status(200).json({
        data: { request },
      });
    } catch (err) {
      next(err);
    }
  }

  public async grant(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { selected_fields, selected_document_ids, expires_at } = req.body;

      const consent = await consentService.grantConsent(
        id,
        req.user!.id,
        selected_fields || [],
        selected_document_ids || [],
        expires_at
      );

      res.status(200).json({
        data: { consent },
      });
    } catch (err) {
      next(err);
    }
  }

  public async deny(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      await consentService.denyConsent(id, req.user!.id);
      res.status(200).json({
        data: { success: true, message: 'Consent request denied' },
      });
    } catch (err) {
      next(err);
    }
  }

  public async listConsents(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const consents = await consentService.listConsents(req.user!.id);
      res.status(200).json({
        data: { consents },
      });
    } catch (err) {
      next(err);
    }
  }

  public async revoke(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const consent = await consentService.revokeConsent(id, req.user!.id);
      res.status(200).json({
        data: { consent, success: true, message: 'Consent successfully revoked' },
      });
    } catch (err) {
      next(err);
    }
  }

  public async retryDeletion(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const consent = await consentService.retryConsentDeletion(id, req.user!.id);
      res.status(200).json({
        data: { consent, success: true, message: 'Recipient deletion notification retried' },
      });
    } catch (err) {
      next(err);
    }
  }
}

export const consentController = new ConsentController();
