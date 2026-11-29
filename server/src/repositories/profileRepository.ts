import { dbAdapter } from '../adapters/databaseAdapter';
import { supabaseAdapter } from '../adapters/supabaseAdapter';
import { UserProfile } from '@unified-vault/shared';

export class ProfileRepository {
  public async findByUserId(userId: string): Promise<UserProfile | undefined> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { data, error } = await client
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .maybeSingle();

        if (error) {
          console.warn('[SUPABASE PROFILE_REPO] findByUserId error:', error.message);
        } else if (data) {
          return {
            id: data.id,
            full_name: data.full_name,
            date_of_birth: data.date_of_birth,
            email: data.email,
            phone: data.phone,
            address_line: data.address_line,
            city: data.city,
            state: data.state,
            postal_code: data.postal_code,
            institution: data.institution,
            degree: data.degree,
            branch: data.branch,
            semester: data.semester,
            created_at: data.created_at,
            updated_at: data.updated_at,
          };
        }
      } catch (err: any) {
        console.warn('[SUPABASE PROFILE_REPO] Network error, fallback to local store:', err.message);
      }
    }
    return dbAdapter.getState().profiles.find((p) => p.id === userId);
  }

  public async upsert(profile: UserProfile): Promise<UserProfile> {
    const now = new Date().toISOString();
    const payload: UserProfile = {
      ...profile,
      created_at: profile.created_at || now,
      updated_at: now,
    };

    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { error } = await client.from('profiles').upsert(
          {
            id: payload.id,
            full_name: payload.full_name,
            date_of_birth: payload.date_of_birth,
            email: payload.email,
            phone: payload.phone,
            address_line: payload.address_line,
            city: payload.city,
            state: payload.state,
            postal_code: payload.postal_code,
            institution: payload.institution,
            degree: payload.degree,
            branch: payload.branch,
            semester: payload.semester,
            created_at: payload.created_at,
            updated_at: payload.updated_at,
          },
          { onConflict: 'id' }
        );

        if (error) {
          const isNetworkError = error.message?.includes('fetch failed') || error.message?.includes('Failed to fetch');
          if (isNetworkError) {
            console.warn('[SUPABASE PROFILE_REPO] Network offline during upsert, fallback to local store:', error.message);
          } else {
            console.error('[SUPABASE PROFILE_REPO] upsert error:', error.message);
            throw new Error(`Database error upserting profile: ${error.message}`);
          }
        }
      } catch (err: any) {
        if (err.message?.includes('Database error')) throw err;
        console.warn('[SUPABASE PROFILE_REPO] Network error during upsert:', err.message);
      }
    }

    // Keep local store synchronized
    const state = dbAdapter.getState();
    const index = state.profiles.findIndex((p) => p.id === payload.id);
    if (index >= 0) {
      state.profiles[index] = { ...state.profiles[index], ...payload };
    } else {
      state.profiles.push(payload);
    }
    dbAdapter.saveState();

    return payload;
  }
}

export const profileRepository = new ProfileRepository();
