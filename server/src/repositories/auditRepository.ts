import { dbAdapter } from '../adapters/databaseAdapter';
import { AccessLogEntry } from '@unified-vault/shared';

export class AuditRepository {
  public log(entry: AccessLogEntry): AccessLogEntry {
    const state = dbAdapter.getState();
    state.access_logs.push(entry);
    dbAdapter.saveState();
    return entry;
  }

  public findByOwnerId(ownerId: string): AccessLogEntry[] {
    const state = dbAdapter.getState();
    return state.access_logs
      .filter((l) => l.owner_id === ownerId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }
}

export const auditRepository = new AuditRepository();
