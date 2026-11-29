import { dbAdapter } from '../adapters/databaseAdapter';
import { supabaseAdapter } from '../adapters/supabaseAdapter';
import { AccessLogEntry } from '@unified-vault/shared';

export class AuditRepository {
  public async log(entry: AccessLogEntry): Promise<AccessLogEntry> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { error } = await client.from('access_logs').insert({
          id: entry.id,
          owner_id: entry.owner_id,
          recipient_id: entry.recipient_id,
          application_id: entry.application_id || null,
          consent_id: entry.consent_id || null,
          event_type: entry.event_type,
          resource_type: entry.resource_type || null,
          resource_id: entry.resource_id || null,
          outcome: entry.outcome,
          reason: entry.reason || null,
          created_at: entry.created_at || new Date().toISOString(),
        });
        if (error) {
          console.error('[AUDIT_REPO] Supabase log error, falling back to local:', error);
          this.logLocal(entry);
        }
      } catch (err) {
        console.error('[AUDIT_REPO] Supabase exception, falling back to local:', err);
        this.logLocal(entry);
      }
      return entry;
    }
    return this.logLocal(entry);
  }

  private logLocal(entry: AccessLogEntry): AccessLogEntry {
    const state = dbAdapter.getState();
    state.access_logs.push(entry);
    dbAdapter.saveState();
    return entry;
  }

  public async findByOwnerId(ownerId: string): Promise<AccessLogEntry[]> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { data, error } = await client
          .from('access_logs')
          .select('*')
          .eq('owner_id', ownerId)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('[AUDIT_REPO] Supabase findByOwnerId error, falling back to local:', error);
          return this.findByOwnerIdLocal(ownerId);
        }
        return data as AccessLogEntry[];
      } catch (err) {
        console.error('[AUDIT_REPO] Supabase exception, falling back to local:', err);
        return this.findByOwnerIdLocal(ownerId);
      }
    }
    return this.findByOwnerIdLocal(ownerId);
  }

  private findByOwnerIdLocal(ownerId: string): AccessLogEntry[] {
    const state = dbAdapter.getState();
    return state.access_logs
      .filter((l) => l.owner_id === ownerId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }
}

export const auditRepository = new AuditRepository();
