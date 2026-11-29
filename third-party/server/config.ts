import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load from local third-party/.env if present, otherwise from root .env
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
  port: parseInt(process.env.RECIPIENT_PORT || '5002', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.RECIPIENT_CORS_ORIGIN || 'http://localhost:5174',
  uivApiBaseUrl: process.env.UIV_API_BASE_URL || 'http://localhost:5001/api',
  recipientId: process.env.RECIPIENT_ID || 'state-merit-scholarship',
  webhookSecret: process.env.REVOCATION_WEBHOOK_SECRET || 'demo-hmac-webhook-shared-secret-fs-ps04-2026',
  storageDir: path.resolve(process.cwd(), process.env.RECIPIENT_STORAGE_DIR || './third-party/recipient_storage'),
  
  // Separate Recipient Supabase Project Credentials
  supabaseUrl: (process.env.RECIPIENT_SUPABASE_URL || '').replace(/\/rest\/v1\/?$/, '').replace(/\/$/, ''),
  supabaseAnonKey: process.env.RECIPIENT_SUPABASE_ANON_KEY || '',
  supabaseServiceRoleKey: process.env.RECIPIENT_SUPABASE_SERVICE_ROLE_KEY || '',
  storageBucket: process.env.RECIPIENT_STORAGE_BUCKET || 'scholarship-documents',
};
