import { auditRepository } from '../repositories/auditRepository';
import { AccessLogEntry } from '@unified-vault/shared';

export class AuditService {
  public async getLogs(ownerId: string): Promise<AccessLogEntry[]> {
    return await auditRepository.findByOwnerId(ownerId);
  }
}

export const auditService = new AuditService();
