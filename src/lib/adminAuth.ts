/**
 * Admin Authentication Helpers
 * Provides utilities to get user info from both NextAuth sessions and custom auth
 */

/**
 * Get user data from the user cookie
 * This cookie is set by both custom login API and useAuthSync hook for NextAuth
 */
export function getUserFromCookie(): { id?: string; name?: string; email?: string; role?: string; locationCountryId?: string; locationIds?: string[] } | null {
  if (typeof document === 'undefined') return null;
  
  try {
    const cookieMatch = document.cookie.split('; ').find(c => c.startsWith('user='));
    if (!cookieMatch) return null;
    
    const cookieValue = cookieMatch.split('=')[1];
    return JSON.parse(decodeURIComponent(cookieValue));
  } catch (error) {
    console.error('Error parsing user cookie:', error);
    return null;
  }
}

/**
 * Get user data from localStorage auth object
 * This is set by the custom email/password login
 */
export function getUserFromLocalStorage(): { id?: string; role?: string; user?: any } | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const authData = localStorage.getItem('auth');
    if (!authData) return null;
    
    const parsed = JSON.parse(authData);
    if (!parsed.isAuthenticated) return null;
    
    return {
      id: parsed.user?.id || parsed.id,
      role: parsed.role,
      user: parsed.user,
    };
  } catch (error) {
    console.error('Error parsing localStorage auth:', error);
    return null;
  }
}

/**
 * Get unified user info from any available source
 * Checks cookie first (works for both NextAuth and custom auth), then localStorage
 */
export function getAuthUser(): { id: string; role: string; locationCountryId?: string; locationIds?: string[] } | null {
  // Priority 1: Cookie (works for both NextAuth via useAuthSync and custom login)
  const cookieUser = getUserFromCookie();
  if (cookieUser?.id && cookieUser?.role) {
    return {
      id: cookieUser.id,
      role: cookieUser.role,
      locationCountryId: cookieUser.locationCountryId,
      locationIds: cookieUser.locationIds,
    };
  }
  
  // Priority 2: localStorage (custom email/password login)
  const localUser = getUserFromLocalStorage();
  if (localUser?.id && localUser?.role) {
    return {
      id: localUser.id,
      role: localUser.role,
    };
  }
  
  return null;
}

/**
 * Get user info from NextAuth session (client-side)
 * Must be called from a component that has access to useSession
 */
export function getUserFromSession(session: any): { id: string; role: string; locationCountryId?: string; locationIds?: string[] } | null {
  if (!session?.user) return null;
  
  return {
    id: session.user.id,
    role: session.user.role,
    locationCountryId: session.user.locationCountryId,
    locationIds: session.user.locationIds,
  };
}
