import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { config } from '../config';

export interface AuthenticatedWebhookRequest extends Request {
  rawBody?: string;
}

export const verifyHmacSignature = (
  req: AuthenticatedWebhookRequest,
  res: Response,
  next: NextFunction
): void => {
  const signature = req.headers['x-vault-signature'] as string;
  const timestamp = req.headers['x-vault-timestamp'] as string;

  if (!signature || !timestamp) {
    res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'Missing x-vault-signature or x-vault-timestamp headers' },
    });
    return;
  }

  // 1. Replay protection: Ensure timestamp is within 5 minutes (300,000 ms)
  const eventTime = parseInt(timestamp, 10);
  const now = Date.now();
  if (isNaN(eventTime) || Math.abs(now - eventTime) > 5 * 60 * 1000) {
    res.status(401).json({
      error: { code: 'REPLAY_DETECTED', message: 'Webhook timestamp is outside the acceptable 5-minute freshness window' },
    });
    return;
  }

  // 2. Compute expected HMAC-SHA256 signature
  const bodyString = req.rawBody || JSON.stringify(req.body);
  const dataToSign = `${timestamp}.${bodyString}`;
  const expectedSignature = crypto
    .createHmac('sha256', config.webhookSecret)
    .update(dataToSign)
    .digest('hex');

  // 3. Constant-time signature comparison
  const sigBuffer = Buffer.from(signature, 'hex');
  const expectedBuffer = Buffer.from(expectedSignature, 'hex');

  if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
    res.status(401).json({
      error: { code: 'INVALID_SIGNATURE', message: 'HMAC signature verification failed' },
    });
    return;
  }

  next();
};
