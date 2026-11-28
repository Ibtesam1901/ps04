import { Response, NextFunction } from 'express';
import { auditService } from '../services/auditService';
import { AuthenticatedRequest } from '../types';

export class AuditController {
  public list(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const logs = auditService.getLogs(req.user!.id);
      res.status(200).json({
        data: { logs },
      });
    } catch (err) {
      next(err);
    }
  }
}

export const auditController = new AuditController();
