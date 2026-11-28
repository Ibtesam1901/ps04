import { dbAdapter, UserAccount } from '../adapters/databaseAdapter';

export class UserRepository {
  public findById(id: string): UserAccount | undefined {
    return dbAdapter.getState().users.find((u) => u.id === id);
  }

  public findByEmail(email: string): UserAccount | undefined {
    return dbAdapter.getState().users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }

  public create(user: UserAccount): UserAccount {
    dbAdapter.getState().users.push(user);
    dbAdapter.saveState();
    return user;
  }
}

export const userRepository = new UserRepository();
