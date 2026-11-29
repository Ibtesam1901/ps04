import { Response, NextFunction } from 'express';
import { documentService } from '../services/documentService';
import { AuthenticatedRequest } from '../types';
import { DocumentCategory } from '@unified-vault/shared';

export class DocumentController {
  public async upload(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const file = req.file;
      const { category, display_name } = req.body;

      if (!file) {
        res.status(400).json({
          error: { code: 'FILE_REQUIRED', message: 'No file was provided in the upload' },
        });
        return;
      }

      if (!category) {
        res.status(400).json({
          error: { code: 'CATEGORY_REQUIRED', message: 'Document category must be specified' },
        });
        return;
      }

      const document = await documentService.uploadDocument(
        req.user!.id,
        file,
        category as DocumentCategory,
        display_name
      );

      res.status(201).json({
        data: { document },
      });
    } catch (err) {
      next(err);
    }
  }

  public async list(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const documents = await documentService.listDocuments(req.user!.id);
      res.status(200).json({
        data: { documents },
      });
    } catch (err) {
      next(err);
    }
  }

  public async getOne(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { document, stream } = await documentService.getDocumentStream(id, req.user!.id);

      res.setHeader('Content-Type', document.mime_type);
      res.setHeader('Content-Disposition', `inline; filename="${document.original_filename}"`);
      stream.pipe(res);
    } catch (err) {
      next(err);
    }
  }

  public async delete(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      await documentService.deleteDocument(id, req.user!.id);
      res.status(200).json({
        data: { success: true, message: 'Document removed from vault' },
      });
    } catch (err) {
      next(err);
    }
  }
}

export const documentController = new DocumentController();
