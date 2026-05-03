import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { clearClientAuth, getClientAuthUser, syncLegacyAuthFromProfile } from '@/lib/clientAuth';


interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
    approvalStatus?: string | null;
  };
}

interface WithAuthOptions {
  requiredRoles?: string[]; // Specific roles required
  adminOnly?: boolean; // Shorthand for admin roles
  redirectTo?: string; // Custom redirect path
}

const withAuth = <P extends object>(
  WrappedComponent: React.ComponentType<P>,
  options: WithAuthOptions = {}
) => {
  return function AuthenticatedComponent(props: P) {
    const { data: session, status } = useSession();
    const [authState, setAuthState] = useState<AuthState>({
      isAuthenticated: false,
      isLoading: true,
    });
    const router = useRouter();

    const {
      requiredRoles = [],
      adminOnly = false,
      redirectTo = '/auth/login'
    } = options;

    // Define admin roles
    const adminRoles = ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER'];

    useEffect(() => {
      const fallbackUser = getClientAuthUser({ sessionUser: session?.user || null });

      // Prefer the resolved NextAuth state, but don't block forever if we already
      // have legacy/cookie auth available and NextAuth is slow to hydrate.
      if (status !== 'loading' || fallbackUser) {
        checkAuth();
        return;
      }

      const timeoutId = window.setTimeout(() => {
        checkAuth();
      }, 1500);

      return () => window.clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session, status]);

    const hasRequiredRole = (user: NonNullable<AuthState['user']>): boolean => {
      const userRole = user.role;

      // If user is a HOST, they must be APPROVED to access protected routes
      if (userRole === 'HOST' && user.approvalStatus !== 'APPROVED') {
        return false;
      }

      // If admin only, check if user has admin role
      if (adminOnly && !adminRoles.includes(userRole)) {
        return false;
      }

      // If specific roles required, check if user has one of them
      if (requiredRoles.length > 0 && !requiredRoles.includes(userRole)) {
        return false;
      }

      return true;
    };

    const checkAuth = async () => {
      try {
        let userData = getClientAuthUser({ sessionUser: session?.user || null });
        const shouldRefreshLegacyState = !session?.user;

        // Check if user is authenticated
        if (!userData) {
          redirectToLogin();
          return;
        }

        if (shouldRefreshLegacyState) {
          try {
            const res = await fetch('/api/account/profile', {
              cache: 'no-store',
              credentials: 'same-origin',
            });

            if (res.ok) {
              const profile = await res.json();
              const refreshedAuth = syncLegacyAuthFromProfile(profile);

              if (refreshedAuth?.user) {
                userData = {
                  id: refreshedAuth.user.id,
                  name: refreshedAuth.user.name,
                  email: refreshedAuth.user.email,
                  role: refreshedAuth.role || 'CUSTOMER',
                  approvalStatus: refreshedAuth.user.approvalStatus || undefined,
                };
              }
            }
          } catch (refreshError) {
            console.error('Failed to refresh legacy auth state:', refreshError);
          }
        }

        // Check role-based access
        if (!hasRequiredRole(userData)) {
          redirectToUnauthorized();
          return;
        }

        // User is authenticated and authorized
        setAuthState({
          isAuthenticated: true,
          isLoading: false,
          user: userData,
        });

      } catch (error) {
        console.error('Auth check failed:', error);
        redirectToLogin();
      }
    };

    const redirectToLogin = () => {
      // Clean up any invalid auth data
      clearClientAuth();

      setAuthState({
        isAuthenticated: false,
        isLoading: false,
      });

      router.push(redirectTo);
    };

    const redirectToUnauthorized = () => {
      setAuthState({
        isAuthenticated: false,
        isLoading: false,
      });

      router.push('/unauthorized'); // Create this page for role-based access denial
    };

    // Loading state
    if (authState.isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Verifying authentication...</p>
          </div>
        </div>
      );
    }

    // Not authenticated or authorized
    if (!authState.isAuthenticated) {
      return null; // Will redirect via useEffect
    }

    // Authenticated and authorized - render the protected component
    return <WrappedComponent {...props} currentUser={authState.user} />;
  };
};

export default withAuth;

// Convenience functions for different access levels
export const withAdminAuth = <P extends object>(WrappedComponent: React.ComponentType<P>) =>
  withAuth(WrappedComponent, { requiredRoles: ['SUBLOCATION_PARTNER', 'COUNTRY_HEAD', 'ADMIN'] });

export const withSuperAdminAuth = <P extends object>(WrappedComponent: React.ComponentType<P>) =>
  withAuth(WrappedComponent, { requiredRoles: ['ADMIN', 'SUPER_ADMIN'] });

export const withCountryHeadAuth = <P extends object>(WrappedComponent: React.ComponentType<P>) =>
  withAuth(WrappedComponent, { requiredRoles: ['COUNTRY_HEAD', 'ADMIN', 'SUPER_ADMIN'] });

export const withPartnerAuth = <P extends object>(WrappedComponent: React.ComponentType<P>) =>
  withAuth(WrappedComponent, { requiredRoles: ['SUBLOCATION_PARTNER', 'COUNTRY_HEAD', 'ADMIN', 'SUPER_ADMIN'] });

// Allow HOSTs limited access (pages that opt-in to this wrapper) alongside admin roles
export const withHostOrAdminAuth = <P extends object>(WrappedComponent: React.ComponentType<P>) =>
  withAuth(WrappedComponent, { requiredRoles: ['SUBLOCATION_PARTNER', 'COUNTRY_HEAD', 'ADMIN', 'HOST'] });
