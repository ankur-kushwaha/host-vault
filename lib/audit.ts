import type { Db } from 'mongodb';
import type { AuditEvent, AuditEventType } from './types';

type AuditInput = Omit<AuditEvent, 'id' | 'createdAt'>;

export async function recordAuditEvent(db: Db, event: AuditInput) {
  const record: AuditEvent = {
    ...event,
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString()
  };
  await db.collection<AuditEvent>('auditEvents').insertOne(record);
  return record;
}

export function auditTypeForChange(conditionChanged: boolean, spotChanged: boolean): AuditEventType | null {
  if (conditionChanged) return 'condition';
  if (spotChanged) return 'spot';
  return null;
}
