import { Response, NextFunction } from 'express';
import { applicationService } from '../services/applicationService';
import { AuthenticatedRequest } from '../types';

export class ApplicationController {
  public list(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const applications = applicationService.listApplications();
      res.status(200).json({
        data: { applications },
      });
    } catch (err) {
      next(err);
    }
  }

  public getOne(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const { id } = req.params;
      const application = applicationService.getApplication(id);
      res.status(200).json({
        data: { application },
      });
    } catch (err) {
      next(err);
    }
  }

  public getReadiness(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const { id } = req.params;
      const readiness = applicationService.calculateReadiness(id, req.user!.id);
      res.status(200).json({
        data: { readiness },
      });
    } catch (err) {
      next(err);
    }
  }
}

export const applicationController = new ApplicationController();
