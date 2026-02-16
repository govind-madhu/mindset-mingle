import { getServerSession } from "next-auth/next";
import { authOptions } from "./auth";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import prisma from "./prisma";

export async function getAuthUser() {
  // First, try to get NextAuth session
  const session = await getServerSession(authOptions);
  if (session?.user) {
    return {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role,
      firstName: session.user.firstName,
      lastName: session.user.lastName,
      locationCountryId: session.user.locationCountryId,
      locationIds: session.user.locationIds,
      isOAuth: true,
    };
  }

  // Fallback to existing JWT cookie authentication
  const cookieStore = cookies();
  const authToken = cookieStore.get("auth-token")?.value;
  
  if (!authToken) {
    return null;
  }

  try {
    const payload = jwt.verify(authToken, process.env.JWT_SECRET!) as any;
    
    // Get user details from database
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { role: true },
    });

    if (!user) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
      role: user.role?.name,
      firstName: user.firstName,
      lastName: user.lastName,
      locationCountryId: user.locationCountryId,
      locationIds: user.locationIds,
      isOAuth: false,
    };
  } catch (error) {
    return null;
  }
}

export async function isAuthenticated() {
  const user = await getAuthUser();
  return !!user;
}

export async function hasRole(requiredRoles: string | string[]) {
  const user = await getAuthUser();
  if (!user?.role) return false;
  
  const roles = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
  return roles.includes(user.role);
}
