import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { documentRepository } from '../repositories/documentRepository';
import { storageAdapter } from '../adapters/storageAdapter';
import { VaultDocument, DocumentCategory, ALLOWED_MIME_TYPES, MAX_FILE_SIZE_BYTES } from '@unified-vault/shared';

export class DocumentService {
  public async uploadDocument(
    ownerId: string,
    file: Express.Multer.File,
    category: DocumentCategory,
    displayName?: string
  ): Promise<VaultDocument> {
    if (!file) {
      const error: any = new Error('No file was uploaded');
      error.status = 400;
      error.code = 'FILE_REQUIRED';
      throw error;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      const error: any = new Error(`File size exceeds maximum allowed limit of 10 MB`);
      error.status = 400;
      error.code = 'FILE_TOO_LARGE';
      throw error;
    }

    // MIME type check
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      const error: any = new Error(`File type '${file.mimetype}' is not permitted. Allowed types: PDF, PNG, JPG`);
      error.status = 400;
      error.code = 'INVALID_MIME_TYPE';
      throw error;
    }

    // Magic bytes verification
    this.verifyMagicBytes(file.buffer, file.mimetype);

    const docId = uuidv4();
    const ext = path.extname(file.originalname) || this.getExtensionFromMime(file.mimetype);
    const storageKey = `${docId}${ext}`;

    await storageAdapter.saveFile(storageKey, file.buffer);

    const now = new Date().toISOString();
    const docRecord: VaultDocument = {
      id: docId,
      owner_id: ownerId,
      category,
      display_name: displayName?.trim() || file.originalname,
      original_filename: file.originalname,
      mime_type: file.mimetype,
      file_size: file.size,
      storage_key: storageKey,
      created_at: now,
      updated_at: now,
    };

    return documentRepository.create(docRecord);
  }

  public listDocuments(ownerId: string): VaultDocument[] {
    return documentRepository.findByOwnerId(ownerId);
  }

  public getDocument(id: string, ownerId: string): VaultDocument {
    const doc = documentRepository.findByIdAndOwner(id, ownerId);
    if (!doc) {
      const error: any = new Error('Document not found or access denied');
      error.status = 404;
      error.code = 'DOCUMENT_NOT_FOUND';
      throw error;
    }
    return doc;
  }

  public async getDocumentStream(id: string, ownerId: string): Promise<{ document: VaultDocument; stream: any }> {
    const document = this.getDocument(id, ownerId);
    const stream = await storageAdapter.getFileStream(document.storage_key);
    return { document, stream };
  }

  public async deleteDocument(id: string, ownerId: string): Promise<void> {
    const document = this.getDocument(id, ownerId);
    await storageAdapter.deleteFile(document.storage_key);
    documentRepository.delete(id, ownerId);
  }

  private verifyMagicBytes(buffer: Buffer, mime: string): void {
    if (buffer.length < 4) {
      throw new Error('Corrupted or invalid file buffer');
    }

    if (mime === 'application/pdf') {
      const pdfMagic = buffer.toString('utf8', 0, 4);
      if (pdfMagic !== '%PDF') {
        const error: any = new Error('File contents do not match PDF specification');
        error.status = 400;
        error.code = 'MAGIC_BYTE_MISMATCH';
        throw error;
      }
    } else if (mime === 'image/png') {
      if (buffer[0] !== 0x89 || buffer[1] !== 0x50 || buffer[2] !== 0x4e || buffer[3] !== 0x47) {
        const error: any = new Error('File contents do not match PNG specification');
        error.status = 400;
        error.code = 'MAGIC_BYTE_MISMATCH';
        throw error;
      }
    } else if (mime === 'image/jpeg' || mime === 'image/jpg') {
      if (buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[2] !== 0xff) {
        const error: any = new Error('File contents do not match JPEG specification');
        error.status = 400;
        error.code = 'MAGIC_BYTE_MISMATCH';
        throw error;
      }
    }
  }

  private getExtensionFromMime(mime: string): string {
    switch (mime) {
      case 'application/pdf':
        return '.pdf';
      case 'image/png':
        return '.png';
      case 'image/jpeg':
      case 'image/jpg':
        return '.jpg';
      default:
        return '.dat';
    }
  }
}

export const documentService = new DocumentService();
