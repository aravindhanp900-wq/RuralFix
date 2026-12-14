import { Complaint, IssueCategory, IssueSeverity, UserRole } from '../../shared/types';
import { ALL_ROLES } from '../../shared/constants/rbac';

export interface CreateComplaintInput {
  title: string;
  category: IssueCategory;
  description: string;
  location: Complaint['location'];
  photoBefore: string;
  severity?: IssueSeverity;
  reportedBy: Complaint['reportedBy'];
}

export function isValidRole(role: unknown): role is UserRole {
  return typeof role === 'string' && ALL_ROLES.includes(role as UserRole);
}

export function validateComplaintPayload(payload: any): {
  valid: boolean;
  error?: string;
} {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'Invalid complaint payload.' };
  }
  if (!payload.title || typeof payload.title !== 'string') {
    return { valid: false, error: 'Complaint title is required.' };
  }
  return { valid: true };
}
