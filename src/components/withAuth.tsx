import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';


interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
    approvalStatus?: string;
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
      // Only check auth when NextAuth session status is determined
      if (status !== 'loading') {
        checkAuth();
      }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session, status]);

    const getCookieValue = (name: string): string | null => {
      if (typeof document === 'undefined') return null;

      const value = `; ${document.cookie}`;
      const parts = value.split(`; ${name}=`);
      if (parts.length === 2) {
        const cookieValue = parts.pop()?.split(';').shift();
        return cookieValue ? decodeURIComponent(cookieValue) : null;
      }
      return null;
    };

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
        let userData: AuthState['user'] | null = null;

        // Method 1: Check NextAuth session first
        if (session?.user) {
          userData = {
            id: session.user.id,
            name: session.user.name || '',
            email: session.user.email || '',
            role: session.user.role || 'CUSTOMER',
            approvalStatus: session.user.approvalStatus,
          };
        }

        // Method 2: Check for user data in cookie
        if (!userData) {
          const userCookie = getCookieValue('user');
          if (userCookie) {
            try {
              userData = JSON.parse(userCookie);
            } catch (parseError) {
              console.error('Failed to parse user cookie:', parseError);
            }
          }
        }

        // Method 3: Check localStorage as fallback
        if (!userData) {
          const authData = localStorage.getItem('auth');
          if (authData) {
            try {
              const parsed = JSON.parse(authData);
              // Handle the custom auth format: { isAuthenticated, role, user: {...}, token }
              if (parsed.isAuthenticated && parsed.user) {
                userData = {
                  id: parsed.user.id,
                  name: parsed.user.name,
                  email: parsed.user.email,
                  role: parsed.role,
                  approvalStatus: parsed.user.approvalStatus // Assuming localized auth stores this too, but if not, logic might fail safely (undefined !== APPROVED)
                };
              }
            } catch (parseError) {
              console.error('Failed to parse auth data:', parseError);
              localStorage.removeItem('auth');
            }
          }
        }

        // Check if user is authenticated
        if (!userData) {
          redirectToLogin();
          return;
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
      localStorage.removeItem('auth');
      document.cookie = 'user=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';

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