import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

/**
 * Get authenticated user info from API request
 * Checks both NextAuth session and custom JWT auth
 */
export async function getApiUser(request: Request): Promise<{
  userId: string;
  role: string;
  locationCountryId?: string;
  locationIds?: string[];
} | null> {
  // Method 1: Check NextAuth session via session token cookie
  try {
    const cookieHeader = request.headers.get('cookie') || '';
    const cookies = cookieHeader.split(';').reduce((acc, cookie) => {
      const [key, ...rest] = cookie.trim().split('=');
      if (key && rest) {
        acc[key] = rest.join('=');
      }
      return acc;
    }, {} as Record<string, string>);

    const sessionToken = cookies['__Secure-next-auth.session-token'] || cookies['next-auth.session-token'];

    if (sessionToken) {
      // Look up session in database
      const session = await prisma.session.findUnique({
        where: { sessionToken },
        include: {
          user: {
            include: { role: true }
          }
        }
      });

      if (session?.user) {
        // Ensure role exists, default to CUSTOMER if not
        const roleName = session.user.role?.name || 'CUSTOMER';

        return {
          userId: session.user.id,
          role: roleName,
          locationCountryId: session.user.locationCountryId || undefined,
          locationIds: session.user.locationIds || undefined,
        };
      }
    }
  } catch (error) {
    console.error('[apiAuth] Error getting NextAuth session from database:', error);
  }

  // Method 2: Check custom JWT auth-token cookie
  try {
    const cookieHeader = request.headers.get('cookie') || '';
    // Re-parse cookies if needed, or reuse the logic if I structured it better. 
    // For minimal change, I'll do a quick parse here or use the same map if I hoist it.
    // Let's use simple find for this one as it's a specific custom token.
    const token = cookieHeader
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('auth-token='))
      ?.split('=')[1];

    if (token) {
      const decoded: any = jwt.verify(token, process.env.JWT_SECRET!);
      if (decoded?.userId) {
        // Look up user to ensure we have the latest role, as JWT might not contain it
        const dbUser = await prisma.user.findUnique({
          where: { id: decoded.userId },
          include: { role: true }
        });

        if (dbUser) {
          return {
            userId: dbUser.id,
            role: dbUser.role?.name || 'CUSTOMER',
            locationCountryId: dbUser.locationCountryId || undefined,
            locationIds: dbUser.locationIds || undefined,
          };
        }
      }
    }
  } catch (error) {
    // Token verification failed
  }

  // Method 3: Check user cookie as fallback
  try {
    const cookieHeader = request.headers.get('cookie') || '';
    const userCookie = cookieHeader
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('user='))
      ?.split('=')[1];

    if (userCookie) {
      const decodedUser = JSON.parse(decodeURIComponent(userCookie));
      const roleVal = decodedUser?.role;
      const role = typeof roleVal === 'string' ? roleVal : roleVal?.name;

      if (decodedUser?.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: decodedUser.id },
          include: { role: true }
        });

        if (dbUser) {
          return {
            userId: dbUser.id,
            role: dbUser.role?.name || 'CUSTOMER',
            locationCountryId: dbUser.locationCountryId || undefined,
            locationIds: dbUser.locationIds || undefined,
          };
        }
      }
    }
  } catch (error) {
    // Cookie parsing failed
  }

  return null;
}

/**
 * Check if user has admin privileges
 */
export function isAdmin(role: string): boolean {
  return role === 'ADMIN' || role === 'SUPER_ADMIN';
}

/**
 * Check if user can modify a target user
 */
export function canModifyUser(requesterRole: string, targetRole: string): boolean {
  if (isAdmin(requesterRole)) return true;

  if (requesterRole === 'COUNTRY_HEAD') {
    return targetRole !== 'ADMIN' && targetRole !== 'SUPER_ADMIN' && targetRole !== 'COUNTRY_HEAD';
  }

  if (requesterRole === 'SUBLOCATION_PARTNER') {
    return targetRole === 'HOST';
  }

  return false;
}

/**
 * Require authenticated user with specific role(s)
 * Returns authenticated user or null with error response
 */
export async function requireAuth(
  request: Request,
  allowedRoles?: string[]
): Promise<{
  user: {
    userId: string;
    role: string;
    locationCountryId?: string;
    locationIds?: string[];
  } | null;
  error?: Response;
}> {
  const user = await getApiUser(request);

  if (!user) {
    return {
      user: null,
      error: new Response(
        JSON.stringify({ error: 'Unauthorized - Authentication required' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      )
    };
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return {
      user: null,
      error: new Response(
        JSON.stringify({ error: 'Forbidden - Insufficient permissions' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      )
    };
  }

  return { user };
}
