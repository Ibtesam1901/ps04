import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config';
import { RevocationWebhookPayload, RevocationWebhookResponse } from '@unified-vault/shared';

export interface WebhookDeliveryResult {
  success: boolean;
  attempts: number;
  response?: RevocationWebhookResponse;
  error?: string;
}

export class WebhookService {
  /**
   * Dispatches an authenticated HMAC-SHA256 revocation notification to the recipient platform.
   * Includes signature generation, timestamp header for replay protection, and retry attempts.
   */
  public async dispatchRevocation(
    consentId: string,
    ownerId: string,
    recipientId: string,
    maxRetries: number = 2
  ): Promise<WebhookDeliveryResult> {
    const eventId = `evt_${uuidv4()}`;
    const timestamp = Date.now().toString();

    const payload: RevocationWebhookPayload = {
      event_id: eventId,
      event_type: 'consent_revoked',
      consent_id: consentId,
      owner_id: ownerId,
      recipient_id: recipientId,
      timestamp: new Date().toISOString(),
    };

    const payloadString = JSON.stringify(payload);
    const dataToSign = `${timestamp}.${payloadString}`;
    const signature = crypto
      .createHmac('sha256', config.webhookSecret)
      .update(dataToSign)
      .digest('hex');

    let attempt = 0;
    let lastError = '';

    while (attempt <= maxRetries) {
      attempt++;
      try {
        const res = await fetch(config.recipientWebhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-vault-signature': signature,
            'x-vault-timestamp': timestamp,
          },
          body: payloadString,
        });

        if (res.ok) {
          const json = await res.json();
          return {
            success: true,
            attempts: attempt,
            response: json.data as RevocationWebhookResponse,
          };
        }

        const errText = await res.text();
        lastError = `Recipient returned HTTP ${res.status}: ${errText}`;
      } catch (err: any) {
        lastError = `Network delivery error: ${err.message}`;
      }

      // If failed and retries left, wait brief delay before retrying
      if (attempt <= maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
      }
    }

    return {
      success: false,
      attempts: attempt,
      error: lastError,
    };
  }
}

export const webhookService = new WebhookService();
