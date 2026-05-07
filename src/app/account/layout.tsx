'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import Navigation from '@/components/Navigation';
import { User, Calendar, Heart, Settings, LogOut, Banknote } from 'lucide-react';
import { useLogout } from '@/hooks/useLogout';
import Link from 'next/link';

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const logout = useLogout();
  const { data: session, status } = useSession();

  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    // Don't redirect while NextAuth is loading
    if (status === "loading") return;

    // Check for NextAuth session first
    if (session?.user) return; // User is authenticated via NextAuth

    // Fallback to legacy authentication check
    const auth = localStorage.getItem('auth');
    if (!auth) {
      router.push('/auth/login');
    }
  }, [router, session, status]);

  if (!isClient) return null;

  const userMenuItems = [
    {
      name: 'Profile',
      href: '/account/profile',
      icon: User,
      description: 'Manage your personal information'
    },
    {
      name: 'My Bookings',
      href: '/account/bookings',
      icon: Calendar,
      description: 'View and manage your bookings'
    },
    {
      name: 'Saved Experiences',
      href: '/account/saved',
      icon: Heart,
      description: 'Your saved experiences and wishlist'
    },
    {
      name: 'Saved Events',
      href: '/account/saved-events',
      icon: Calendar,
      description: 'Your saved events and favorites'
    },
    // {
    //   name: 'Commissions',
    //   href: '/account/commissions',
    //   icon: Banknote,
    //   description: 'View your earnings'
    // },
    // {
    //   name: 'Settings',
    //   href: '/account/settings',
    //   icon: Settings,
    //   description: 'Account settings and preferences'
    // }
  ];

  // Filter menu items based on user role
  const filteredMenuItems = userMenuItems.filter((item) => {
    // Determine user role from session or localStorage
    let userRole = session?.user?.role;
    if (!userRole && typeof window !== 'undefined') {
      const authStr = localStorage.getItem('auth');
      if (authStr) {
        try {
          const auth = JSON.parse(authStr);
          userRole = auth.role;
        } catch (e) {}
      }
    }

    // Hide 'Commissions' for customers
    if (item.name === 'Commissions' && userRole === 'CUSTOMER') {
      return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="pt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="lg:grid lg:grid-cols-12 lg:gap-8">
            {/* Sidebar */}
            <div className="lg:col-span-3">
              <nav className="space-y-1 bg-white rounded-lg shadow-sm p-4 sticky top-24 h-fit">
                {filteredMenuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`group flex items-center px-3 py-3 text-sm font-medium rounded-md transition-colors duration-150 ${isActive
                        ? 'bg-teal-50 text-teal-700 border-r-2 border-teal-500'
                        : 'text-gray-900 hover:bg-teal-50 hover:text-teal-700'
                        }`}
                    >
                      <Icon className={`flex-shrink-0 -ml-1 mr-3 h-5 w-5 transition-colors duration-150 ${isActive
                        ? 'text-teal-500'
                        : 'text-gray-400 group-hover:text-teal-500'
                        }`} />
                      <div>
                        <span className={`font-medium ${isActive ? 'text-teal-700' : 'text-gray-900 group-hover:text-teal-700'
                          }`}>
                          {item.name}
                        </span>
                        <p className={`text-xs mt-0.5 ${isActive ? 'text-teal-600' : 'text-gray-500 group-hover:text-teal-600'
                          }`}>
                          {item.description}
                        </p>
                      </div>
                    </Link>
                  );
                })}
                <div className="border-t border-gray-200 my-3"></div>
                <button
                  onClick={logout}
                  className="w-full flex items-center px-3 py-3 text-sm font-medium rounded-md text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors duration-150"
                >
                  <LogOut className="flex-shrink-0 -ml-1 mr-3 h-5 w-5" />
                  Sign Out
                </button>
              </nav>
            </div>

            {/* Main content */}
            <main className="mt-8 lg:mt-0 lg:col-span-9">
              <div className="bg-white shadow rounded-lg">
                {children}
              </div>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
} 