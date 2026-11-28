import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from '../config';

export class SupabaseAdapter {
  private client: SupabaseClient | null = null;
  public isConfigured: boolean = false;

  constructor() {
    if (config.supabaseUrl && (config.supabaseServiceRoleKey || config.supabaseAnonKey)) {
      const key = config.supabaseServiceRoleKey || config.supabaseAnonKey;
      this.client = createClient(config.supabaseUrl, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      });
      this.isConfigured = true;
      console.log('[SUPABASE]: Connected to Supabase Project:', config.supabaseUrl);
    } else {
      this.isConfigured = false;
      console.log('[SUPABASE]: No Supabase credentials provided; running on built-in local transactional relational engine.');
    }
  }

  public getClient(): SupabaseClient {
    if (!this.client) {
      throw new Error('Supabase client is not configured. Check SUPABASE_URL and keys in .env.');
    }
    return this.client;
  }
}

export const supabaseAdapter = new SupabaseAdapter();
