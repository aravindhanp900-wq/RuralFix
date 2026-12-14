import {
  extractBearerOrCookieToken,
  requireServerRole,
  verifyFirebaseIdToken,
  VerifiedServerUser,
} from '../database/firebaseAdmin';
import { backendEnv } from '../config/env';
import { UserRole } from '../../shared/types';

export { extractBearerOrCookieToken, verifyFirebaseIdToken };
export type { VerifiedServerUser };

export async function authorizeRequest(
  request: Request,
  allowedRoles: UserRole[]
): Promise<{ ok: true; user: VerifiedServerUser | null } | { ok: false; status: number; error: string }> {
  if (!backendEnv.isFirebaseEnabled()) {
    return { ok: true, user: null };
  }
  const result = await requireServerRole(request, allowedRoles);
  if (!result.ok) {
    return result;
  }
  return { ok: true, user: result.user };
}
