'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Navigation from '@/components/Navigation';
import { User, Calendar, Heart, LogOut, Banknote, Sparkles } from 'lucide-react';
import { useLogout } from '@/hooks/useLogout';
import Link from 'next/link';
import { useAuthSync } from '@/hooks/useAuthSync';
import { getClientAuthUser } from '@/lib/clientAuth';

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const logout = useLogout();
  const { session, status } = useAuthSync();

  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    // Don't redirect while NextAuth is loading
    if (status === "loading") return;

    const authUser = getClientAuthUser({ sessionUser: session?.user || null });
    if (!authUser) {
      router.push('/auth/login');
    }
  }, [router, session, status]);

  if (!isClient) return null;

  const userMenuItems = [
    {
      name: 'Profile',
      href: '/account/profile',
      icon: User,
      description: 'Your details, host status, and account basics'
    },
    {
      name: 'My Bookings',
      href: '/account/bookings',
      icon: Calendar,
      description: 'Track upcoming plans, past bookings, and changes'
    },
    {
      name: 'Saved Experiences',
      href: '/account/saved',
      icon: Heart,
      description: 'Experiences you want to come back to'
    },
    {
      name: 'Saved Events',
      href: '/account/saved-events',
      icon: Calendar,
      description: 'Events you have bookmarked for later'
    },
    {
      name: 'Commissions',
      href: '/account/commissions',
      icon: Banknote,
      description: 'Booking value, share percentage, and earnings'
    },
    // {
    //   name: 'Settings',
    //   href: '/account/settings',
    //   icon: Settings,
    //   description: 'Account settings and preferences'
    // }
  ];

  // Filter menu items based on user role
  const filteredMenuItems = userMenuItems.filter((item) => {
    const userRole = getClientAuthUser({ sessionUser: session?.user || null })?.role;

    // Hide 'Commissions' for customers
    if (item.name === 'Commissions' && userRole === 'CUSTOMER') {
      return false;
    }
    return true;
  });

  const currentSection = filteredMenuItems.find((item) => item.href === pathname);

  return (
    <div className="min-h-screen bg-[#f7f6f2]">
      <Navigation />
      <div className="pt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <section className="mb-8 overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#13294B] via-[#18345e] to-[#327D81] text-white shadow-[0_24px_70px_rgba(19,41,75,0.18)]">
            <div className="flex flex-col gap-4 p-6 sm:p-8">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white/90 backdrop-blur">
                <Sparkles className="h-4 w-4" />
                Account hub
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  {currentSection?.name || 'My Account'}
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-white/80 sm:text-base">
                  {currentSection?.description || 'Everything personal, saved, booked, and earned in one place.'}
                </p>
              </div>
            </div>
          </section>

          <div className="lg:grid lg:grid-cols-12 lg:gap-8">
            {/* Sidebar */}
            <div className="lg:col-span-3">
              <nav className="sticky top-24 h-fit rounded-[1.5rem] border border-gray-100 bg-white p-4 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
                <div className="mb-3 px-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#327D81]">Navigation</p>
                </div>
                <div className="space-y-2">
                {filteredMenuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`group flex items-start rounded-2xl px-4 py-4 text-sm transition-all duration-150 ${isActive
                        ? 'bg-[#eaf6f6] text-[#13294B] shadow-sm ring-1 ring-[#c7e4e5]'
                        : 'text-gray-900 hover:bg-[#f7fbfc]'
                        }`}
                    >
                      <div className={`mr-3 rounded-xl p-2 transition-colors duration-150 ${isActive ? 'bg-white text-[#327D81]' : 'bg-gray-50 text-gray-400 group-hover:text-[#327D81]'}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <span className={`block font-semibold ${isActive ? 'text-[#13294B]' : 'text-gray-900'
                          }`} />
                        <span className={`block font-semibold ${isActive ? 'text-[#13294B]' : 'text-gray-900'}`}>
                          {item.name}
                        </span>
                        <p className={`mt-1 text-xs leading-5 ${isActive ? 'text-[#327D81]' : 'text-gray-500'
                          }`}>
                          {item.description}
                        </p>
                      </div>
                    </Link>
                  );
                })}
                </div>
                <div className="border-t border-gray-200 my-3"></div>
                <button
                  onClick={logout}
                  className="w-full flex items-center rounded-2xl px-4 py-3 text-sm font-medium text-red-600 transition-colors duration-150 hover:bg-red-50 hover:text-red-700"
                >
                  <LogOut className="mr-3 h-5 w-5 flex-shrink-0" />
                  Sign Out
                </button>
              </nav>
            </div>

            {/* Main content */}
            <main className="mt-8 lg:mt-0 lg:col-span-9">
              <div className="overflow-hidden rounded-[1.5rem] border border-gray-100 bg-white shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
                {children}
              </div>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
} 
