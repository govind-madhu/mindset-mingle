"use client";

import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";

export function useAuth() {
  const { data: session, status } = useSession();
  const [legacyAuth, setLegacyAuth] = useState<any>(null);

  useEffect(() => {
    // Check for legacy auth in localStorage
    if (typeof window !== "undefined") {
      const authData = localStorage.getItem("auth");
      if (authData) {
        try {
          setLegacyAuth(JSON.parse(authData));
        } catch (error) {
          console.error("Error parsing legacy auth data:", error);
        }
      }
    }
  }, []);

  // Return NextAuth session if available, otherwise legacy auth
  if (session) {
    return {
      user: {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
        role: session.user.role || "CUSTOMER",
        firstName: session.user.firstName,
        lastName: session.user.lastName,
        locationCountryId: session.user.locationCountryId,
        locationIds: session.user.locationIds,
      },
      isAuthenticated: true,
      isLoading: false,
      isOAuth: true,
    };
  }

  if (legacyAuth?.isAuthenticated) {
    return {
      user: legacyAuth.user,
      isAuthenticated: legacyAuth.isAuthenticated,
      isLoading: false,
      isOAuth: false,
    };
  }

  return {
    user: null,
    isAuthenticated: false,
    isLoading: status === "loading",
    isOAuth: false,
  };
}
