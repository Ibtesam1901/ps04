import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const config = {
  port: parseInt(process.env.PORT || '5001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'demo-super-secret-jwt-key-24hr-hackathon-fs-ps04',
  storageDir: path.resolve(process.cwd(), process.env.STORAGE_DIR || './vault_storage'),
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  webhookSecret: process.env.REVOCATION_WEBHOOK_SECRET || 'demo-hmac-webhook-shared-secret-fs-ps04-2026',
  recipientWebhookUrl: process.env.RECIPIENT_WEBHOOK_URL || 'http://localhost:5002/api/webhooks/revocation',
};
