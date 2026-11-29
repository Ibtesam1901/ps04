import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from '../config';

export class SupabaseAdapter {
  private client: SupabaseClient | null = null;
  public isConfigured: boolean = false;

  constructor() {
    this.init();
  }

  public init(): void {
    if (config.supabaseUrl && (config.supabaseServiceRoleKey || config.supabaseAnonKey)) {
      const key = config.supabaseServiceRoleKey || config.supabaseAnonKey;
      try {
        this.client = createClient(config.supabaseUrl, key, {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
          },
        });
        this.isConfigured = true;
        console.log('[SUPABASE]: Initialized client for:', config.supabaseUrl);
      } catch (err) {
        console.error('[SUPABASE]: Initialization error:', err);
        this.client = null;
        this.isConfigured = false;
      }
    } else {
      this.isConfigured = false;
      console.log('[SUPABASE]: No credentials provided; running on built-in local transactional database.');
    }
  }

  public get isAvailable(): boolean {
    return this.isConfigured && this.client !== null;
  }

  public getClient(): SupabaseClient {
    if (!this.client) {
      throw new Error('Supabase client is not configured. Verify SUPABASE_URL and keys in .env.');
    }
    return this.client;
  }
}

export const supabaseAdapter = new SupabaseAdapter();
