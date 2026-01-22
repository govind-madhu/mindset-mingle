"use client";

import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";

export function useAuthSync() {
  const { data: session, status } = useSession();
  const [legacyAuth, setLegacyAuth] = useState<any>(null);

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

  // Return NextAuth session if available, otherwise legacy auth
  const currentSession = session || (legacyAuth?.isAuthenticated ? {
    user: {
      id: legacyAuth.user.id,
      email: legacyAuth.user.email,
      name: legacyAuth.user.name,
      role: legacyAuth.role,
      firstName: legacyAuth.user.name?.split(' ')[0],
      lastName: legacyAuth.user.name?.split(' ').slice(1).join(' '),
    }
  } : null);

  return {
    session: currentSession,
    status: session ? status : (legacyAuth?.isAuthenticated ? "authenticated" : "unauthenticated"),
    isLoading: status === "loading",
  };
}
