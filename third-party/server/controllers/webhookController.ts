import { Response, NextFunction } from 'express';
import { AuthenticatedWebhookRequest } from '../middleware/verifyHmacSignature';
import { deletionService } from '../services/deletionService';
import { RevocationWebhookPayload } from '@unified-vault/shared';

export class WebhookController {
  public async handleRevocation(
    req: AuthenticatedWebhookRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const payload = req.body as RevocationWebhookPayload;

      if (!payload.consent_id || !payload.event_id) {
        res.status(400).json({
          error: { code: 'INVALID_PAYLOAD', message: 'consent_id and event_id are required' },
        });
        return;
      }

      const result = await deletionService.processRevocation(payload);
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  }
}

export const webhookController = new WebhookController();
