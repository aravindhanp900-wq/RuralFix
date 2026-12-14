import { INITIAL_COMPLAINTS } from '../database/seedData';
import { Complaint } from '../../shared/types';
import { computeComplaintSeverity } from './aiEngine.service';

export function listComplaints(): Complaint[] {
  return INITIAL_COMPLAINTS;
}

export function createComplaintRecord(payload: Record<string, any>): Complaint {
  const newId = `RF-2026-${Math.floor(100 + Math.random() * 900)}`;
  const now = new Date().toISOString();
  const computed = computeComplaintSeverity({
    category: payload.category || 'other',
    description: `${payload.title || ''} ${payload.description || ''}`,
  });

  return {
    ...(payload as Omit<Complaint, 'id' | 'createdAt' | 'updatedAt'>),
    id: newId,
    severity: payload.severity || computed.severity,
    status: payload.status || 'reported',
    createdAt: now,
    updatedAt: now,
  };
}
