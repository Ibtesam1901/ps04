import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { documentRepository } from '../repositories/documentRepository';
import { storageAdapter } from '../adapters/storageAdapter';
import { VaultDocument, DocumentCategory, ALLOWED_MIME_TYPES, MAX_FILE_SIZE_BYTES } from '@unified-vault/shared';

export class DocumentService {
  /**
   * Detects the genuine MIME type from the file's binary magic bytes / signature.
   * Returns null if signature does not match any recognized format.
   */
  public detectMimeFromBuffer(buffer: Buffer): string | null {
    if (!buffer || buffer.length < 3) {
      return null;
    }

    // PDF magic bytes: %PDF (0x25 0x50 0x44 0x46)
    if (
      buffer.length >= 4 &&
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46
    ) {
      return 'application/pdf';
    }

    // PNG magic bytes: \x89PNG (0x89 0x50 0x4E 0x47)
    if (
      buffer.length >= 4 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      return 'image/png';
    }

    // JPEG / JPG magic bytes: 0xFF 0xD8 0xFF
    if (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      return 'image/jpeg';
    }

    return null;
  }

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

    if (!file.buffer || file.buffer.length === 0) {
      const error: any = new Error('Uploaded file is empty or corrupted');
      error.status = 400;
      error.code = 'FILE_EMPTY';
      throw error;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      const error: any = new Error(`File size exceeds maximum allowed limit of 10 MB`);
      error.status = 400;
      error.code = 'FILE_TOO_LARGE';
      throw error;
    }

    // 1. Inspect upload metadata
    const rawMime = (file.mimetype || '').trim().toLowerCase();
    const originalExt = path.extname(file.originalname || '').toLowerCase();

    // 2. Binary signature detection
    const signatureMime = this.detectMimeFromBuffer(file.buffer);

    let resolvedMime: string;

    if (signatureMime) {
      // Binary signature matched a known valid format
      if (rawMime && rawMime !== 'application/octet-stream') {
        const isJpegFamily = (rawMime === 'image/jpeg' || rawMime === 'image/jpg') && signatureMime === 'image/jpeg';
        if (rawMime !== signatureMime && !isJpegFamily) {
          const error: any = new Error(`File contents (${signatureMime}) do not match declared MIME type (${rawMime})`);
          error.status = 400;
          error.code = 'MAGIC_BYTE_MISMATCH';
          throw error;
        }
        // Preserve client's specific valid variant (e.g. image/jpg vs image/jpeg)
        resolvedMime = rawMime;
      } else {
        // Client passed generic application/octet-stream or omitted type, resolve using verified signature
        resolvedMime = signatureMime;
      }
    } else {
      // Signature was not recognized
      if (ALLOWED_MIME_TYPES.includes(rawMime)) {
        // Client claimed a supported MIME type, but binary verification failed
        const error: any = new Error(`File contents do not match ${rawMime} specification`);
        error.status = 400;
        error.code = 'MAGIC_BYTE_MISMATCH';
        throw error;
      }

      const error: any = new Error(`File type '${file.mimetype || 'unknown'}' is not permitted. Allowed types: PDF, PNG, JPG`);
      error.status = 400;
      error.code = 'INVALID_MIME_TYPE';
      throw error;
    }

    // Final check against allowed MIME types
    if (!ALLOWED_MIME_TYPES.includes(resolvedMime)) {
      const error: any = new Error(`File type '${resolvedMime}' is not permitted. Allowed types: PDF, PNG, JPG`);
      error.status = 400;
      error.code = 'INVALID_MIME_TYPE';
      throw error;
    }

    const targetDisplayName = displayName?.trim() || file.originalname;

    // Check if user already has an existing document with the exact same category and display name
    const existingDocs = await documentRepository.findByOwnerId(ownerId);
    const existingDoc = existingDocs.find(
      (d) =>
        d.category === category &&
        d.display_name.trim().toLowerCase() === targetDisplayName.toLowerCase()
    );

    const docId = existingDoc ? existingDoc.id : uuidv4();
    const ext = originalExt || this.getExtensionFromMime(resolvedMime);
    const storageKey = `${docId}${ext}`;

    // If an existing document had a different storage key (e.g. extension changed), remove the old file
    if (existingDoc && existingDoc.storage_key && existingDoc.storage_key !== storageKey) {
      await storageAdapter.deleteFile(existingDoc.storage_key).catch((delErr) => {
        console.warn('[DOC_SERVICE] Warning deleting previous storage file:', delErr.message);
      });
    }

    // Explicitly pass resolved MIME type to storage adapter so Supabase receives the correct contentType
    await storageAdapter.saveFile(storageKey, file.buffer, resolvedMime);

    const now = new Date().toISOString();
    const docRecord: VaultDocument = {
      id: docId,
      owner_id: ownerId,
      category,
      display_name: targetDisplayName,
      original_filename: file.originalname,
      mime_type: resolvedMime,
      file_size: file.size,
      storage_key: storageKey,
      created_at: existingDoc ? existingDoc.created_at : now,
      updated_at: now,
    };

    try {
      if (existingDoc) {
        return await documentRepository.update(docRecord);
      } else {
        return await documentRepository.create(docRecord);
      }
    } catch (err) {
      // Rollback newly uploaded storage file on DB failure to prevent orphaned storage objects
      console.warn(`[DOC_SERVICE]: Database save failed for ${docId}, rolling back storage object:`, err);
      await storageAdapter.deleteFile(storageKey).catch((delErr) => {
        console.error(`[DOC_SERVICE]: Failed to rollback storage object ${storageKey}:`, delErr);
      });
      throw err;
    }
  }

  public async listDocuments(ownerId: string): Promise<VaultDocument[]> {
    return await documentRepository.findByOwnerId(ownerId);
  }

  public async getDocument(id: string, ownerId: string): Promise<VaultDocument> {
    const doc = await documentRepository.findByIdAndOwner(id, ownerId);
    if (!doc) {
      const error: any = new Error('Document not found or access denied');
      error.status = 404;
      error.code = 'DOCUMENT_NOT_FOUND';
      throw error;
    }
    return doc;
  }

  public async getDocumentStream(id: string, ownerId: string): Promise<{ document: VaultDocument; stream: any }> {
    const document = await this.getDocument(id, ownerId);
    const stream = await storageAdapter.getFileStream(document.storage_key);
    return { document, stream };
  }

  public async deleteDocument(id: string, ownerId: string): Promise<void> {
    const document = await this.getDocument(id, ownerId);
    await storageAdapter.deleteFile(document.storage_key);
    await documentRepository.delete(id, ownerId);
  }

  public getExtensionFromMime(mime: string): string {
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
