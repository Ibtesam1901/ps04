import { Request, Response, NextFunction } from 'express';
import { retrievalService } from '../services/retrievalService';

export class RetrievalController {
  public async getAuthorizedProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { consentId } = req.params;
      const recipientId = (req.headers['x-recipient-id'] as string) || (req.query.recipient_id as string);

      const { profile, documents } = await retrievalService.retrieveProfileAndDocuments(consentId, recipientId);
      res.status(200).json({
        data: { profile, documents },
      });
    } catch (err) {
      next(err);
    }
  }

  public async getAuthorizedDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { consentId, documentId } = req.params;
      const recipientId = (req.headers['x-recipient-id'] as string) || (req.query.recipient_id as string);

      const { document, stream } = await retrievalService.retrieveDocument(consentId, documentId, recipientId);

      res.setHeader('Content-Type', document.mime_type);
      res.setHeader('Content-Disposition', `inline; filename="${document.original_filename}"`);
      stream.pipe(res);
    } catch (err) {
      next(err);
    }
  }
}

export const retrievalController = new RetrievalController();
