import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import { config } from '../config';
import { supabaseAdapter } from './supabaseAdapter';

export class StorageAdapter {
  private baseDir: string;
  private bucketName: string = 'vault-documents';

  constructor() {
    this.baseDir = config.storageDir;
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }
  }

  public getFilePath(storageKey: string): string {
    const sanitizedKey = path.basename(storageKey);
    return path.join(this.baseDir, sanitizedKey);
  }

  /**
   * Resolves the explicit contentType from provided MIME type, buffer magic bytes,
   * or storage key extension. Ensures 'application/octet-stream' is never used for valid documents/images.
   */
  public resolveContentType(storageKey: string, buffer?: Buffer, declaredMime?: string): string {
    const cleanDeclared = (declaredMime || '').trim().toLowerCase();
    if (cleanDeclared && cleanDeclared !== 'application/octet-stream') {
      return cleanDeclared;
    }

    // Inspect buffer magic bytes
    if (buffer && buffer.length >= 3) {
      // PDF: %PDF (0x25 0x50 0x44 0x46)
      if (buffer.length >= 4 && buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
        return 'application/pdf';
      }
      // PNG: \x89PNG (0x89 0x50 0x4E 0x47)
      if (buffer.length >= 4 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
        return 'image/png';
      }
      // JPEG: 0xFF 0xD8 0xFF
      if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return 'image/jpeg';
      }
    }

    // Fallback to extension
    const ext = path.extname(storageKey).toLowerCase();
    if (ext === '.pdf') return 'application/pdf';
    if (ext === '.png') return 'image/png';
    if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';

    return cleanDeclared || 'application/octet-stream';
  }

  public async saveFile(storageKey: string, buffer: Buffer, mimeType?: string): Promise<void> {
    const sanitizedKey = path.basename(storageKey);

    // Save to local filesystem
    const filePath = this.getFilePath(sanitizedKey);
    await fs.promises.writeFile(filePath, buffer);

    // If Supabase Storage is configured, upload to private bucket
    if (supabaseAdapter.isAvailable) {
      const contentType = this.resolveContentType(sanitizedKey, buffer, mimeType);

      try {
        const client = supabaseAdapter.getClient();
        const { error } = await client.storage
          .from(this.bucketName)
          .upload(sanitizedKey, buffer, {
            contentType,
            upsert: true,
          });

        if (error) {
          const isNetworkError =
            error.message?.includes('fetch failed') ||
            error.message?.includes('Failed to fetch') ||
            (error as any).name === 'StorageUnknownError';

          if (isNetworkError) {
            console.warn(`[SUPABASE STORAGE]: Network unreachable during upload for ${sanitizedKey} (${contentType}), preserved in local storage.`);
          } else {
            console.error(`[SUPABASE STORAGE]: Error uploading ${sanitizedKey} (${contentType}):`, error.message);
            throw new Error(`Supabase Storage upload failed: ${error.message}`);
          }
        } else {
          console.log(`[SUPABASE STORAGE]: Successfully uploaded ${sanitizedKey} (${contentType}) to bucket '${this.bucketName}'`);
        }
      } catch (err: any) {
        if (err.message?.includes('Supabase Storage upload failed')) {
          throw err;
        }
        console.warn(`[SUPABASE STORAGE]: Network error during upload to ${this.bucketName}:`, err.message);
      }
    }
  }

  public async getFileBuffer(storageKey: string): Promise<Buffer> {
    const sanitizedKey = path.basename(storageKey);

    // Check Supabase Storage first if configured
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { data, error } = await client.storage
          .from(this.bucketName)
          .download(sanitizedKey);

        if (!error && data) {
          const arrayBuffer = await data.arrayBuffer();
          return Buffer.from(arrayBuffer);
        }
      } catch (err: any) {
        console.warn(`[SUPABASE STORAGE]: Fallback to local disk for ${sanitizedKey}:`, err.message);
      }
    }

    // Local filesystem read
    const filePath = this.getFilePath(sanitizedKey);
    if (!fs.existsSync(filePath)) {
      throw new Error('File not found in storage');
    }
    return fs.promises.readFile(filePath);
  }

  public async getFileStream(storageKey: string): Promise<Readable> {
    const buffer = await this.getFileBuffer(storageKey);
    return Readable.from(buffer);
  }

  public async deleteFile(storageKey: string): Promise<void> {
    const sanitizedKey = path.basename(storageKey);

    // Delete from Supabase Storage if configured
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        await client.storage.from(this.bucketName).remove([sanitizedKey]);
      } catch (err: any) {
        console.warn(`[SUPABASE STORAGE]: Error removing ${sanitizedKey}:`, err.message);
      }
    }

    // Delete local file
    const filePath = this.getFilePath(sanitizedKey);
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  }
}

export const storageAdapter = new StorageAdapter();
