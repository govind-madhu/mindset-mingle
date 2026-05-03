"use client";

import { signOut, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { clearClientAuth } from "@/lib/clientAuth";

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
      
      clearClientAuth();
      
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
