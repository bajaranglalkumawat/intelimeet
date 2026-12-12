import { AuditLog } from '../models/index.js';

export async function audit(input: {
  userId?: string;
  organizationId?: string;
  action: string;
  resource?: string;
  resourceId?: string;
  ip?: string;
}) {
  await AuditLog.create(input);
}
