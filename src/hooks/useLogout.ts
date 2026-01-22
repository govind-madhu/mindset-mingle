"use client";

import { signOut, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export function useLogout() {
  const { data: session } = useSession();
  const router = useRouter();

  const logout = async () => {
    try {
      // If user is logged in via NextAuth, sign them out
      if (session) {
        await signOut({ 
          callbackUrl: '/',
          redirect: false
        });
      }
      
      // Clear legacy auth from localStorage
      if (typeof window !== "undefined") {
        localStorage.removeItem("auth");
      }
      
      // Clear any auth cookies
      document.cookie = 'user=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      document.cookie = 'auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      
      // Redirect to home page
      router.push('/');
      
    } catch (error) {
      console.error('Logout error:', error);
      // Force redirect even if there's an error
      router.push('/');
    }
  };

  return logout;
}
