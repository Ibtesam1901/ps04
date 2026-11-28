import { auditRepository } from '../repositories/auditRepository';
import { AccessLogEntry } from '@unified-vault/shared';

export class AuditService {
  public getLogs(ownerId: string): AccessLogEntry[] {
    return auditRepository.findByOwnerId(ownerId);
  }
}

export const auditService = new AuditService();
