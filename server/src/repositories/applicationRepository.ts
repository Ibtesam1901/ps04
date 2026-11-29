import { dbAdapter } from '../adapters/databaseAdapter';
import { supabaseAdapter } from '../adapters/supabaseAdapter';
import { DemoApplication, ApplicationRequirement } from '@unified-vault/shared';

export class ApplicationRepository {
  public async findAll(): Promise<DemoApplication[]> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { data: apps, error: appErr } = await client
          .from('applications')
          .select('*, requirements:application_requirements(*)')
          .eq('enabled', true)
          .order('created_at', { ascending: true });

        if (!appErr && apps && apps.length > 0) {
          return apps.map((a: any) => ({
            id: a.id,
            slug: a.slug,
            name: a.name,
            description: a.description,
            recipient_label: a.recipient_label,
            purpose: a.purpose,
            enabled: a.enabled,
            created_at: a.created_at,
            requirements: a.requirements || [],
          }));
        }
      } catch (err: any) {
        console.warn('[SUPABASE APP_REPO] Network error, fallback to local store:', err.message);
      }
    }

    const state = dbAdapter.getState();
    return state.applications.map((app) => ({
      ...app,
      requirements: state.application_requirements.filter((r) => r.application_id === app.id),
    }));
  }

  public async findById(id: string): Promise<DemoApplication | undefined> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        // Query by id OR by slug
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
        const query = client.from('applications').select('*, requirements:application_requirements(*)');

        const { data, error } = isUuid
          ? await query.eq('id', id).maybeSingle()
          : await query.eq('slug', id).maybeSingle();

        if (!error && data) {
          return {
            id: data.id,
            slug: data.slug,
            name: data.name,
            description: data.description,
            recipient_label: data.recipient_label,
            purpose: data.purpose,
            enabled: data.enabled,
            created_at: data.created_at,
            requirements: data.requirements || [],
          };
        }
      } catch (err: any) {
        console.warn('[SUPABASE APP_REPO] Network error, fallback to local store:', err.message);
      }
    }

    const state = dbAdapter.getState();
    const app = state.applications.find((a) => a.id === id || a.slug === id);
    if (!app) return undefined;
    return {
      ...app,
      requirements: state.application_requirements.filter((r) => r.application_id === app.id),
    };
  }

  public async getRequirements(applicationId: string): Promise<ApplicationRequirement[]> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { data, error } = await client
          .from('application_requirements')
          .select('*')
          .eq('application_id', applicationId);

        if (!error && data) {
          return data;
        }
      } catch (err: any) {
        console.warn('[SUPABASE APP_REPO] getRequirements fallback:', err.message);
      }
    }
    return dbAdapter.getState().application_requirements.filter((r) => r.application_id === applicationId);
  }
}

export const applicationRepository = new ApplicationRepository();
