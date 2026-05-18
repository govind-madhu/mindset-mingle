'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useLogout } from '@/hooks/useLogout';
import Navigation from '@/components/Navigation';

import {
  Users,
  Globe,
  MapPin,
  CreditCard,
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
  { name: 'Sub-locations', href: '/admin/sublocations', icon: MapPin, roles: ['ADMIN', 'COUNTRY_HEAD'] },
  { name: 'Experiences', href: '/admin/experiences', icon: Star, roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'] },
  { name: 'Events', href: '/admin/events', icon: CalendarDays, roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'] },
  { name: 'Packages', href: '/admin/packages', icon: Package, roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'] },
  { name: 'Bookings', href: '/admin/bookings', icon: ShoppingCart, roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'] },
  { name: 'Commissions', href: '/admin/commissions', icon: CreditCard, roles: ['ADMIN', 'SUPER_ADMIN'] },
  { name: 'Analytics', href: '/admin/analytics', icon: TrendingUp, roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'] },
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

  const consoleSubtitle = userRole === 'HOST'
    ? 'Listings, bookings, and earnings'
    : userRole === 'COUNTRY_HEAD'
      ? 'Country operations'
      : userRole === 'SUBLOCATION_PARTNER'
        ? 'Location operations'
        : 'Platform operations';

  return (
    <div className="min-h-screen bg-[#f6f1e9]">
      {/* Main site header */}
      <Navigation />

      {/* Sidebar */}
      {isClient && showSidebar && (
        <>
          {/* Mobile backdrop (click to close) */}
          {sidebarOpen && (
            <button
              type="button"
              className="lg:hidden fixed inset-0 z-20 bg-slate-950/45 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar backdrop"
            />
          )}

          <div
            className={`fixed top-12 bottom-0 left-0 z-30 flex w-72 transform flex-col overflow-hidden border-r border-white/70 bg-white/95 shadow-2xl shadow-slate-900/10 backdrop-blur md:top-16 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
              } lg:top-16 lg:translate-x-0 transition-transform duration-200 ease-in-out`}
          >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
            <div className="min-w-0">
              <p className="text-[11px] font-black uppercase tracking-[0.22em] text-[#327d81]">
                {userRole === 'HOST' ? 'Host tools' : 'Operations'}
              </p>
              {userRole && (
                <p className="mt-1 truncate text-sm font-semibold text-slate-500">
                  {consoleSubtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              className="lg:hidden rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <nav className="flex min-h-0 flex-1 flex-col px-3 py-4">
            <div className="flex-1 space-y-1 overflow-y-auto pr-1">
              {filteredNavigation.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`group flex items-center rounded-2xl px-3 py-3 text-sm font-bold transition ${isActive
                      ? 'bg-[#327d81] text-white shadow-lg shadow-[#327d81]/20'
                      : 'text-slate-600 hover:bg-[#EDFBFB] hover:text-[#327d81]'
                      }`}
                  >
                    <item.icon
                      className={`mr-3 h-5 w-5 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-[#327d81]'
                        }`}
                    />
                    {item.name}
                    {item.name === 'Experiences' && pendingCounts.experiences > 0 && (
                      <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-black ${isActive ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-700'}`}>
                        {pendingCounts.experiences}
                      </span>
                    )}
                    {item.name === 'Users' && pendingCounts.hostApprovals > 0 && (
                      <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-black ${isActive ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-700'}`}>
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
                className="mt-4 flex items-center rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm font-bold text-slate-700 transition hover:border-[#327d81]/40 hover:bg-[#EDFBFB] hover:text-[#327d81]"
              >
                <ExternalLink className="mr-3 h-5 w-5 text-[#327d81]" />
                Access App
              </a>
            </div>

            {/* Bottom section with sign out */}
            <div className="border-t border-slate-100 pb-4 pt-4">
              <button
                onClick={handleSignOut}
                className="flex w-full items-center rounded-2xl px-3 py-3 text-sm font-bold text-red-600 transition hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="mr-3 h-5 w-5 text-red-500" />
                Sign Out
              </button>
            </div>
          </nav>
          </div>
        </>
      )}

      {/* Main content */}
      {/* Keep content below the main site header on all breakpoints */}
      <div className={isClient && showSidebar ? "lg:pl-72 pt-12 md:pt-16" : "pt-12 md:pt-16"}>
        {/* Top header bar */}
        {isClient && showSidebar && (
          <div className="sticky top-12 z-20 border-b border-white/70 bg-white/90 shadow-sm shadow-slate-200/40 backdrop-blur md:top-16 lg:hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between h-14">
                <div className="flex items-center gap-3 min-w-0">
                  {/* Mobile sidebar toggle (never overlays content) */}
                  <button
                    type="button"
                    className="lg:hidden inline-flex items-center justify-center rounded-full bg-white p-2 text-slate-700 shadow-sm ring-1 ring-inset ring-slate-200 hover:bg-[#EDFBFB] hover:text-[#327d81]"
                    onClick={() => setSidebarOpen((v) => !v)}
                    aria-label={sidebarOpen ? 'Close admin menu' : 'Open admin menu'}
                  >
                    {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                  </button>

                  <div className="min-w-0">
                  <div className="text-base font-black text-slate-950 leading-tight truncate">
                    {userRole === 'ADMIN' && 'System Administration'}
                    {userRole === 'SUPER_ADMIN' && 'System Administration'}
                    {userRole === 'COUNTRY_HEAD' && 'Country Management'}
                    {userRole === 'SUBLOCATION_PARTNER' && 'Location Management'}
                    {userRole === 'HOST' && 'Host Dashboard'}
                  </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs font-semibold text-slate-500">
                  Menu
                </div>
              </div>
            </div>
          </div>
        )}

        <main className="py-4 sm:py-6">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
