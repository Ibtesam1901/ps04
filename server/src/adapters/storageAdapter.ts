import fs from 'fs';
import path from 'path';
import { config } from '../config';

export class StorageAdapter {
  private baseDir: string;

  constructor() {
    this.baseDir = config.storageDir;
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }
  }

  public getFilePath(storageKey: string): string {
    // Prevent directory traversal attacks
    const sanitizedKey = path.basename(storageKey);
    return path.join(this.baseDir, sanitizedKey);
  }

  public async saveFile(storageKey: string, buffer: Buffer): Promise<void> {
    const filePath = this.getFilePath(storageKey);
    await fs.promises.writeFile(filePath, buffer);
  }

  public async getFileStream(storageKey: string): Promise<fs.ReadStream> {
    const filePath = this.getFilePath(storageKey);
    if (!fs.existsSync(filePath)) {
      throw new Error('File not found in storage');
    }
    return fs.createReadStream(filePath);
  }

  public async getFileBuffer(storageKey: string): Promise<Buffer> {
    const filePath = this.getFilePath(storageKey);
    if (!fs.existsSync(filePath)) {
      throw new Error('File not found in storage');
    }
    return fs.promises.readFile(filePath);
  }

  public async deleteFile(storageKey: string): Promise<void> {
    const filePath = this.getFilePath(storageKey);
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  }
}

export const storageAdapter = new StorageAdapter();
