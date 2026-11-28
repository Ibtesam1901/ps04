import { dbAdapter } from '../adapters/databaseAdapter';
import { UserProfile } from '@unified-vault/shared';

export class ProfileRepository {
  public findByUserId(userId: string): UserProfile | undefined {
    return dbAdapter.getState().profiles.find((p) => p.id === userId);
  }

  public upsert(profile: UserProfile): UserProfile {
    const state = dbAdapter.getState();
    const index = state.profiles.findIndex((p) => p.id === profile.id);
    const now = new Date().toISOString();

    if (index >= 0) {
      state.profiles[index] = {
        ...state.profiles[index],
        ...profile,
        updated_at: now,
      };
      dbAdapter.saveState();
      return state.profiles[index];
    } else {
      const newProfile: UserProfile = {
        ...profile,
        created_at: now,
        updated_at: now,
      };
      state.profiles.push(newProfile);
      dbAdapter.saveState();
      return newProfile;
    }
  }
}

export const profileRepository = new ProfileRepository();
