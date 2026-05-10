'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useLogout } from '@/hooks/useLogout';
import withAuth, { withAdminAuth, withHostOrAdminAuth } from '@/components/withAuth';
import Navigation from '@/components/Navigation';

import { CURRENCY_SYMBOL } from "@/lib/constants";
import {
  Users,
  Globe,
  MapPin,
  Calendar,
  CreditCard,
  BarChart,
  Menu,
  X,
  ExternalLink,
  LogOut,
  CalendarDays,
  Package,
  ShoppingCart,
  TrendingUp,
  Star,
} from 'lucide-react';

// Define navigation items with role-based access
// ADMIN, COUNTRY_HEAD, SUBLOCATION_PARTNER: see all items
// HOST: only Experiences, Events, Packages, Bookings
const navigationItems = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: TrendingUp, roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'] },
  { name: 'Users', href: '/admin/users', icon: Users, roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER'] },
  { name: 'Countries', href: '/admin/countries', icon: Globe, roles: ['ADMIN'] },
  { name: 'Sub-locations', href: '/admin/sublocations', icon: MapPin, roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER'] },
  { name: 'Experiences', href: '/admin/experiences', icon: Star, roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'] },
  { name: 'Events', href: '/admin/events', icon: CalendarDays, roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'] },
  { name: 'Packages', href: '/admin/packages', icon: Package, roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'] },
  { name: 'Bookings', href: '/admin/bookings', icon: ShoppingCart, roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'] },
  { name: 'Commissions', href: '/admin/commissions', icon: CreditCard, roles: ['ADMIN', 'SUPER_ADMIN'] },
  { name: 'Analytics', href: '/admin/analytics', icon: TrendingUp, roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER'] },
];

function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const { data: session, status } = useSession();
  const logout = useLogout();
  const pathname = usePathname();
  const router = useRouter();

  // Handle client-side initialization
  useEffect(() => {
    setIsClient(true);

    // Get user role from NextAuth session or localStorage
    let role = null;

    // Method 1: Check NextAuth session (Google OAuth)
    if (session?.user?.role) {
      role = session.user.role;
    }
    // Method 2: Check for user data in cookie (fallback if not in session)
    if (!role) {
      // Helper to get cookie value (simple client-side impl)
      const getCookie = (name: string) => {
        const matches = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/([\.$?*|{}\(\)\[\]\\\/\+^])/g, '\\$1') + '=([^;]*)'));
        return matches ? decodeURIComponent(matches[1]) : undefined;
      };
      const userCookie = getCookie('user');
      if (userCookie) {
        try {
          const parsed = JSON.parse(userCookie);
          if (parsed.role) role = parsed.role;
        } catch (e) {
          console.error('Failed to parse user cookie in layout', e);
        }
      }
    }

    // Method 3: Check localStorage (custom email/password login)
    if (!role) {
      const authData = localStorage.getItem('auth');
      if (authData) {
        try {
          role = JSON.parse(authData).role;
        } catch {
          role = null;
        }
      }
    }

    // Check if user has admin access
    const allowedRoles = ['ADMIN', 'SUPER_ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'];
    setShowSidebar(Boolean(role && allowedRoles.includes(role)));
    setUserRole(role);
    if (role) {
      fetchPendingCounts(role);
    }
  }, [session, status]);

  const [pendingCounts, setPendingCounts] = useState<{ experiences: number; hostApprovals: number }>({ experiences: 0, hostApprovals: 0 });

  const fetchPendingCounts = async (role: string) => {
    try {
      // Don't fetch if not authorized to see pending approvals
      // pending approvals are only for admins, not HOSTS
      if (!['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER'].includes(role)) return;

      // Fetch pending experiences count
      const resExp = await fetch('/api/experiences');
      if (resExp.ok) {
        const data = await resExp.json();
        if (Array.isArray(data)) {
          const count = data.filter((exp: any) => exp.status === 'PENDING').length;
          setPendingCounts(prev => ({ ...prev, experiences: count }));
        }
      }

      // Fetch pending host approvals count
      const resHost = await fetch('/api/admin/host-approvals');
      if (resHost.ok) {
        const data = await resHost.json();
        if (Array.isArray(data)) {
          setPendingCounts(prev => ({ ...prev, hostApprovals: data.length }));
        }
      }
    } catch (error) {
      console.error('Error fetching pending counts:', error);
    }
  };

  // Filter navigation items based on user role
  const getFilteredNavigation = () => {
    if (!userRole) return [];
    return navigationItems.filter(item => item.roles.includes(userRole));
  };

  const handleSignOut = async () => {
    await logout();
  };

  const filteredNavigation = getFilteredNavigation();

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Main site header */}
      <Navigation />

      {/* Sidebar */}
      {isClient && showSidebar && (
        <>
          {/* Mobile backdrop (click to close) */}
          {sidebarOpen && (
            <button
              type="button"
              className="lg:hidden fixed inset-0 z-20 bg-black/30"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar backdrop"
            />
          )}

          <div
            className={`fixed top-12 bottom-0 left-0 z-30 w-64 bg-white shadow-lg transform md:top-16 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
              } lg:top-0 lg:inset-y-0 lg:translate-x-0 transition-transform duration-200 ease-in-out`}
          >
          <div className="flex items-center justify-between h-16 px-4 border-b">
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Admin Dashboard</h1>
              {userRole && (
                <p className="text-xs text-gray-500 capitalize">
                  {userRole.replace('_', ' ').toLowerCase()}
                </p>
              )}
            </div>
            <button
              type="button"
              className="lg:hidden p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <nav className="mt-5 px-2 flex flex-col h-[calc(100vh-4rem)]">
            <div className="flex-1">
              {filteredNavigation.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`group flex items-center px-2 py-2 text-base font-medium rounded-md ${isActive
                      ? 'bg-gray-100 text-gray-900'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                  >
                    <item.icon
                      className={`mr-4 h-6 w-6 ${isActive ? 'text-gray-500' : 'text-gray-400 group-hover:text-gray-500'
                        }`}
                    />
                    {item.name}
                    {item.name === 'Experiences' && pendingCounts.experiences > 0 && (
                      <span className="ml-auto bg-indigo-100 text-indigo-600 py-0.5 px-2 rounded-full text-xs font-medium">
                        {pendingCounts.experiences}
                      </span>
                    )}
                    {item.name === 'Users' && pendingCounts.hostApprovals > 0 && (
                      <span className="ml-auto bg-indigo-100 text-indigo-600 py-0.5 px-2 rounded-full text-xs font-medium">
                        {pendingCounts.hostApprovals}
                      </span>
                    )}
                  </Link>
                );
              })}

              {/* Access App Button */}
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex items-center px-2 py-2 text-base font-medium rounded-md text-blue-600 hover:bg-blue-50 hover:text-blue-700"
              >
                <ExternalLink className="mr-4 h-6 w-6 text-blue-500" />
                Access App
              </a>
            </div>

            {/* Bottom section with sign out */}
            <div className="border-t border-gray-200 pt-4 pb-4">
              <button
                onClick={handleSignOut}
                className="w-full flex items-center px-2 py-2 text-base font-medium rounded-md text-red-600 hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="mr-4 h-6 w-6 text-red-500" />
                Sign Out
              </button>
            </div>
          </nav>
          </div>
        </>
      )}

      {/* Main content */}
      {/* Keep content below the main site header on all breakpoints */}
      <div className={isClient && showSidebar ? "lg:pl-64 pt-12 md:pt-16" : "pt-12 md:pt-16"}>
        {/* Top header bar */}
        {isClient && showSidebar && (
          <div className="sticky top-12 z-20 border-b border-gray-200 bg-white/80 backdrop-blur md:top-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between h-14">
                <div className="flex items-center gap-3 min-w-0">
                  {/* Mobile sidebar toggle (never overlays content) */}
                  <button
                    type="button"
                    className="lg:hidden inline-flex items-center justify-center rounded-md p-2 text-gray-700 hover:bg-white hover:text-gray-900 ring-1 ring-inset ring-gray-200 bg-white/70"
                    onClick={() => setSidebarOpen((v) => !v)}
                    aria-label={sidebarOpen ? 'Close admin menu' : 'Open admin menu'}
                  >
                    {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                  </button>

                  <div className="min-w-0">
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Admin Panel
                  </div>
                  <div className="text-base font-semibold text-gray-900 leading-tight truncate">
                    {userRole === 'ADMIN' && 'System Administration'}
                    {userRole === 'COUNTRY_HEAD' && 'Country Management'}
                    {userRole === 'SUBLOCATION_PARTNER' && 'Location Management'}
                    {userRole === 'HOST' && 'Host Dashboard'}
                  </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline-block h-5 w-px bg-gray-200" />
                  <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-200">
                    {userRole?.replaceAll('_', ' ')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        <main className="py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;