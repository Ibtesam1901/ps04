import { Response, NextFunction } from 'express';
import { profileService } from '../services/profileService';
import { AuthenticatedRequest } from '../types';

export class ProfileController {
  public getProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const profile = profileService.getProfile(req.user!.id);
      res.status(200).json({
        data: { profile },
      });
    } catch (err) {
      next(err);
    }
  }

  public updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const profile = profileService.updateProfile(req.user!.id, req.body);
      res.status(200).json({
        data: { profile },
      });
    } catch (err) {
      next(err);
    }
  }
}

export const profileController = new ProfileController();
