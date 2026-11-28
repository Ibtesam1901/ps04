import { dbAdapter } from '../adapters/databaseAdapter';
import { DemoApplication, ApplicationRequirement } from '@unified-vault/shared';

export class ApplicationRepository {
  public findAll(): DemoApplication[] {
    const state = dbAdapter.getState();
    return state.applications.map((app) => ({
      ...app,
      requirements: state.application_requirements.filter((r) => r.application_id === app.id),
    }));
  }

  public findById(id: string): DemoApplication | undefined {
    const state = dbAdapter.getState();
    const app = state.applications.find((a) => a.id === id || a.slug === id);
    if (!app) return undefined;
    return {
      ...app,
      requirements: state.application_requirements.filter((r) => r.application_id === app.id),
    };
  }

  public getRequirements(applicationId: string): ApplicationRequirement[] {
    return dbAdapter.getState().application_requirements.filter((r) => r.application_id === applicationId);
  }
}

export const applicationRepository = new ApplicationRepository();
