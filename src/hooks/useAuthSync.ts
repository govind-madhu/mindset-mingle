"use client";

import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";
import { readStoredAuth, syncLegacyAuthFromProfile, writeUserCookie } from "@/lib/clientAuth";

export function useAuthSync() {
  const { data: session, status } = useSession();
  const [legacyAuth, setLegacyAuth] = useState<any>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Check for legacy auth in localStorage
    if (typeof window !== "undefined") {
      const parsed = readStoredAuth();
      if (parsed) {
        setLegacyAuth(parsed);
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
        email: session.user.email || '',
        role: session.user.role || 'CUSTOMER',
        firstName: session.user.firstName || undefined,
        lastName: session.user.lastName || undefined,
        locationCountryId: session.user.locationCountryId,
        locationIds: session.user.locationIds,
        approvalStatus: session.user.approvalStatus,
      };

      // Set user cookie for admin pages to read
      writeUserCookie(userData);
      setIsReady(true);
    } else if (legacyAuth) {
      // Legacy auth is already loaded
      setIsReady(true);
    } else {
      // No auth available
      setIsReady(true);
    }
  }, [session, status, legacyAuth]);

  useEffect(() => {
    if (status === "loading" || session?.user || !legacyAuth?.isAuthenticated) {
      return;
    }

    let cancelled = false;

    const refreshLegacyAuth = async () => {
      try {
        const res = await fetch("/api/account/profile", {
          cache: "no-store",
          credentials: "same-origin",
        });

        if (!res.ok) return;

        const profile = await res.json();
        const updatedAuth = syncLegacyAuthFromProfile(profile);

        if (!cancelled && updatedAuth) {
          setLegacyAuth(updatedAuth);
        }
      } catch (error) {
        console.error("Error refreshing legacy auth state:", error);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshLegacyAuth();
      }
    };

    refreshLegacyAuth();
    window.addEventListener("focus", refreshLegacyAuth);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", refreshLegacyAuth);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [legacyAuth?.isAuthenticated, session?.user, status]);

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
