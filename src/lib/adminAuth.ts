/**
 * Admin Authentication Helpers
 * Provides utilities to get user info from both NextAuth sessions and custom auth
 */
import { getClientAuthUser, readUserCookie, readStoredAuth } from '@/lib/clientAuth';

/**
 * Get user data from the user cookie
 * This cookie is set by both custom login API and useAuthSync hook for NextAuth
 */
export function getUserFromCookie(): { id?: string; name?: string; email?: string; role?: string; locationCountryId?: string | null; locationIds?: string[] } | null {
  return readUserCookie();
}

/**
 * Get user data from localStorage auth object
 * This is set by the custom email/password login
 */
export function getUserFromLocalStorage(): { id?: string; role?: string; user?: any } | null {
  const parsed = readStoredAuth();
  if (!parsed) return null;

  return {
    id: parsed.user?.id,
    role: parsed.role,
    user: parsed.user,
  };
}

/**
 * Get unified user info from any available source
 * Checks cookie first (works for both NextAuth and custom auth), then localStorage
 */
export function getAuthUser(): { id: string; role: string; locationCountryId?: string | null; locationIds?: string[] } | null {
  const user = getClientAuthUser();
  if (!user) return null;

  return {
    id: user.id,
    role: user.role,
    locationCountryId: user.locationCountryId,
    locationIds: user.locationIds,
  };
}

/**
 * Get user info from NextAuth session (client-side)
 * Must be called from a component that has access to useSession
 */
export function getUserFromSession(session: any): { id: string; role: string; locationCountryId?: string | null; locationIds?: string[] } | null {
  if (!session?.user) return null;
  
  return {
    id: session.user.id,
    role: session.user.role,
    locationCountryId: session.user.locationCountryId,
    locationIds: session.user.locationIds,
  };
}
