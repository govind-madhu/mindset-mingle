import jwt from 'jsonwebtoken';
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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
  // For database sessions, we need to look up session from session token
  try {
    const cookieHeader = request.headers.get('cookie') || '';
    const sessionToken = cookieHeader
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('next-auth.session-token=') || c.startsWith('__Secure-next-auth.session-token='))
      ?.split('=')[1];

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

      if (session?.user?.role) {
        return {
          userId: session.user.id,
          role: session.user.role.name,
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
    const token = cookieHeader
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('auth-token='))
      ?.split('=')[1];

    if (token) {
      const decoded: any = jwt.verify(token, process.env.JWT_SECRET!);
      if (decoded?.userId && decoded?.role) {
        return {
          userId: decoded.userId,
          role: decoded.role,
        };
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
      
      if (decodedUser?.id && role) {
        return {
          userId: decodedUser.id,
          role: role,
          locationCountryId: decodedUser.locationCountryId,
          locationIds: decodedUser.locationIds,
        };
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
