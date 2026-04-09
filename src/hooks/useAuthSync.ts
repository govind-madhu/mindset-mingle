"use client";

import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";

export function useAuthSync() {
  const { data: session, status } = useSession();
  const [legacyAuth, setLegacyAuth] = useState<any>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Check for legacy auth in localStorage
    if (typeof window !== "undefined") {
      const authData = localStorage.getItem("auth");
      if (authData) {
        try {
          const parsed = JSON.parse(authData);
          if (parsed.isAuthenticated) {
            setLegacyAuth(parsed);
          }
        } catch (error) {
          console.error("Error parsing legacy auth data:", error);
        }
      }
    }
  }, []);

  // Sync NextAuth session to cookie for admin pages compatibility
  useEffect(() => {
    if (status === 'loading') {
      setIsReady(false);
      return;
    }

    if (session?.user && typeof window !== "undefined") {
      const userData = {
        id: session.user.id,
        name: session.user.name || `${session.user.firstName || ''} ${session.user.lastName || ''}`.trim(),
        email: session.user.email,
        role: session.user.role,
        locationCountryId: session.user.locationCountryId,
        locationIds: session.user.locationIds,
        approvalStatus: session.user.approvalStatus,
      };

      // Set user cookie for admin pages to read
      document.cookie = `user=${encodeURIComponent(JSON.stringify(userData))}; Path=/; Max-Age=604800; SameSite=Strict`;
      setIsReady(true);
    } else if (legacyAuth) {
      // Legacy auth is already loaded
      setIsReady(true);
    } else {
      // No auth available
      setIsReady(true);
    }
  }, [session, status, legacyAuth]);

  // Return NextAuth session if available, otherwise legacy auth
  const currentSession = session || (legacyAuth?.isAuthenticated ? {
    user: {
      id: legacyAuth.user.id,
      email: legacyAuth.user.email,
      name: legacyAuth.user.name,
      role: legacyAuth.role,
      approvalStatus: legacyAuth.user.approvalStatus,
      firstName: legacyAuth.user.name?.split(' ')[0],
      lastName: legacyAuth.user.name?.split(' ').slice(1).join(' '),
    }
  } : null);

  return {
    session: currentSession,
    status: session ? status : (legacyAuth?.isAuthenticated ? "authenticated" : "unauthenticated"),
    isLoading: status === "loading" || !isReady,
    isReady,
  };
}
