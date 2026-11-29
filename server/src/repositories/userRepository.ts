import { dbAdapter, UserAccount } from '../adapters/databaseAdapter';
import { supabaseAdapter } from '../adapters/supabaseAdapter';

export class UserRepository {
  public async findById(id: string): Promise<UserAccount | undefined> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { data, error } = await client
          .from('users')
          .select('id, email, password_hash, created_at')
          .eq('id', id)
          .maybeSingle();

        if (error) {
          console.warn('[SUPABASE USER_REPO] findById error:', error.message);
        } else if (data) {
          return {
            id: data.id,
            email: data.email,
            password_hash: data.password_hash,
            created_at: data.created_at,
          };
        }
      } catch (err: any) {
        console.warn('[SUPABASE USER_REPO] Network error, fallback to local store:', err.message);
      }
    }
    return dbAdapter.getState().users.find((u) => u.id === id);
  }

  public async findByEmail(email: string): Promise<UserAccount | undefined> {
    const normalized = email.toLowerCase().trim();
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { data, error } = await client
          .from('users')
          .select('id, email, password_hash, created_at')
          .eq('email', normalized)
          .maybeSingle();

        if (error) {
          console.warn('[SUPABASE USER_REPO] findByEmail error:', error.message);
        } else if (data) {
          return {
            id: data.id,
            email: data.email,
            password_hash: data.password_hash,
            created_at: data.created_at,
          };
        }
      } catch (err: any) {
        console.warn('[SUPABASE USER_REPO] Network error, fallback to local store:', err.message);
      }
    }
    return dbAdapter.getState().users.find((u) => u.email.toLowerCase() === normalized);
  }

  public async create(user: UserAccount): Promise<UserAccount> {
    const normalized: UserAccount = {
      ...user,
      email: user.email.toLowerCase().trim(),
    };

    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { error } = await client.from('users').insert({
          id: normalized.id,
          email: normalized.email,
          password_hash: normalized.password_hash,
          created_at: normalized.created_at,
        });

        if (error) {
          const isNetworkError = error.message?.includes('fetch failed') || error.message?.includes('Failed to fetch');
          if (isNetworkError) {
            console.warn('[SUPABASE USER_REPO] Network offline during create, fallback to local store:', error.message);
          } else {
            console.error('[SUPABASE USER_REPO] create error:', error.message);
            throw new Error(`Database error creating user account: ${error.message}`);
          }
        }
      } catch (err: any) {
        if (err.message?.includes('Database error')) throw err;
        console.warn('[SUPABASE USER_REPO] Network error during create:', err.message);
      }
    }

    // Keep local store synchronized
    const state = dbAdapter.getState();
    const existingIdx = state.users.findIndex((u) => u.id === normalized.id);
    if (existingIdx >= 0) {
      state.users[existingIdx] = normalized;
    } else {
      state.users.push(normalized);
    }
    dbAdapter.saveState();

    return normalized;
  }
}

export const userRepository = new UserRepository();
