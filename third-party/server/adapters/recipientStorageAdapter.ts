import fs from 'fs';
import path from 'path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Readable } from 'stream';
import { config } from '../config';

export class RecipientStorageAdapter {
  private client: SupabaseClient | null = null;
  public isCloudAvailable: boolean = false;
  private localDir: string;

  constructor() {
    this.localDir = config.storageDir;
    if (!fs.existsSync(this.localDir)) {
      fs.mkdirSync(this.localDir, { recursive: true });
    }

    if (config.supabaseUrl && (config.supabaseServiceRoleKey || config.supabaseAnonKey)) {
      const key = config.supabaseServiceRoleKey || config.supabaseAnonKey;
      try {
        this.client = createClient(config.supabaseUrl, key, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        this.isCloudAvailable = true;
        console.log('[RECIPIENT STORAGE]: Initialized Supabase client for bucket:', config.storageBucket);
      } catch (err) {
        console.warn('[RECIPIENT STORAGE]: Initialization error, using local storage fallback:', err);
        this.client = null;
        this.isCloudAvailable = false;
      }
    } else {
      console.log('[RECIPIENT STORAGE]: Running in dedicated local recipient document storage mode.');
    }
  }

  public async saveDocument(
    filename: string,
    data: Buffer,
    mimeType: string
  ): Promise<string> {
    // 1. Always persist to recipient local storage
    const localFilePath = path.join(this.localDir, filename);
    fs.writeFileSync(localFilePath, data);

    // 2. Persist to Recipient Supabase Storage if configured
    if (this.isCloudAvailable && this.client) {
      try {
        const { error } = await this.client.storage
          .from(config.storageBucket)
          .upload(filename, data, {
            contentType: mimeType,
            upsert: true,
          });

        if (error) {
          console.warn('[RECIPIENT STORAGE]: Cloud upload warning, preserved locally:', error.message);
        } else {
          console.log(`[RECIPIENT STORAGE]: Stored '${filename}' in bucket '${config.storageBucket}'`);
        }
      } catch (err: any) {
        console.warn('[RECIPIENT STORAGE]: Network error during upload:', err.message);
      }
    }

    return filename;
  }

  public async getDocumentStream(
    storagePath: string
  ): Promise<{ stream: Readable; length: number } | null> {
    // Try Cloud first if available
    if (this.isCloudAvailable && this.client) {
      try {
        const { data, error } = await this.client.storage
          .from(config.storageBucket)
          .download(storagePath);

        if (!error && data) {
          const buffer = Buffer.from(await data.arrayBuffer());
          const stream = Readable.from(buffer);
          return { stream, length: buffer.length };
        }
      } catch (err: any) {
        console.warn('[RECIPIENT STORAGE]: Cloud download error, falling back to local storage:', err.message);
      }
    }

    // Local recipient storage fallback
    const localFilePath = path.join(this.localDir, storagePath);
    if (fs.existsSync(localFilePath)) {
      const stat = fs.statSync(localFilePath);
      const stream = fs.createReadStream(localFilePath);
      return { stream, length: stat.size };
    }

    return null;
  }

  public async deleteDocument(storagePath: string): Promise<boolean> {
    let deleted = false;

    // 1. Delete from Recipient Cloud Storage
    if (this.isCloudAvailable && this.client) {
      try {
        const { error } = await this.client.storage
          .from(config.storageBucket)
          .remove([storagePath]);

        if (!error) {
          deleted = true;
          console.log(`[RECIPIENT STORAGE]: Deleted '${storagePath}' from bucket '${config.storageBucket}'`);
        }
      } catch (err: any) {
        console.warn('[RECIPIENT STORAGE]: Cloud deletion error:', err.message);
      }
    }

    // 2. Delete from local recipient storage
    const localFilePath = path.join(this.localDir, storagePath);
    if (fs.existsSync(localFilePath)) {
      try {
        fs.unlinkSync(localFilePath);
        deleted = true;
        console.log(`[RECIPIENT STORAGE]: Purged '${storagePath}' from local recipient storage.`);
      } catch (err: any) {
        console.error('[RECIPIENT STORAGE]: Local unlink error:', err.message);
      }
    }

    return deleted;
  }
}

export const recipientStorage = new RecipientStorageAdapter();
