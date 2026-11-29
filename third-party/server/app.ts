import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { scholarshipController } from './controllers/scholarshipController';
import { webhookController } from './controllers/webhookController';
import { verifyHmacSignature, AuthenticatedWebhookRequest } from './middleware/verifyHmacSignature';

export const app = express();

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      callback(null, true);
    } else {
      callback(null, false);
    }
  },
  credentials: true,
}));

// Capture raw body for HMAC signature verification
app.use(express.json({
  verify: (req: AuthenticatedWebhookRequest, _res, buf) => {
    req.rawBody = buf.toString('utf8');
  },
}));

app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'Scholarship Portal Backend', timestamp: new Date().toISOString() });
});

// Scholarship Portal Client Routes
app.post('/api/scholarship/import-uiv', (req, res, next) => scholarshipController.importUiv(req, res, next));
app.post('/api/scholarship/submit', (req, res, next) => scholarshipController.submitApplication(req, res, next));
app.get('/api/scholarship/application-data', (req, res, next) => scholarshipController.getApplicationData(req, res, next));
app.get('/api/scholarship/documents/:docId/download', (req, res, next) => scholarshipController.downloadDocument(req, res, next));
app.get('/api/scholarship/consents/:consentId/revocation-status', (req, res, next) => scholarshipController.checkRevocationStatus(req, res, next));

// Secure Authenticated Server-to-Server Webhook
app.post('/api/webhooks/revocation', verifyHmacSignature as any, (req, res, next) =>
  webhookController.handleRevocation(req as any, res, next)
);

// Global Error Handler
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  const status = err.status || 500;
  console.error('[RECIPIENT SERVER ERROR]:', err);
  res.status(status).json({
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: err.message || 'An internal error occurred on the recipient server',
    },
  });
});
