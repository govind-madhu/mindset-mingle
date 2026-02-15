'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Menu, X, User, LogOut, Calendar, Heart } from 'lucide-react';
import { useLogout } from '@/hooks/useLogout';
import { useAuthSync } from '@/hooks/useAuthSync';
import Image from 'next/image';

function getUserFromLocalStorage() {
  if (typeof window === 'undefined') return null;
  try {
    const authData = localStorage.getItem('auth');
    if (authData) {
      const parsed = JSON.parse(authData);
      return parsed.isAuthenticated ? parsed.user : null;
    }
  } catch {
    return null;
  }
  return null;
}

function getUserFromCookie() {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^| )user=([^;]+)'));
  if (match) {
    try {
      return JSON.parse(decodeURIComponent(match[2]));
    } catch {
      return null;
    }
  }
  return null;
}

export default function Navigation() {
  const [isOpen, setIsOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const router = useRouter();
  const logout = useLogout();
  const { session, status, isLoading } = useAuthSync(); // Use our auth sync hook

  useEffect(() => {
    // Check for user from multiple sources
    const checkUser = () => {
      // Priority: NextAuth session > localStorage > cookie
      if (session?.user) {
        setUser(session.user);
      } else {
        const localStorageUser = getUserFromLocalStorage();
        const cookieUser = getUserFromCookie();
        setUser(localStorageUser || cookieUser);
      }
    };

    checkUser();

    // Check if animation has already played
    const animationPlayed = localStorage.getItem('logoAnimationPlayed');
    if (!animationPlayed) {
      setHasAnimated(true);
      localStorage.setItem('logoAnimationPlayed', 'true');
    }

    // Listen for auth changes
    const interval = setInterval(checkUser, 1000);
    return () => clearInterval(interval);
  }, [session]);

  // If there's no user, prefetch the login page to speed up navigation
  useEffect(() => {
    if (!user) {
      router.prefetch('/auth/login');
    }
  }, [user, router]);

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      // Clear any additional cookies this component was using
      document.cookie = 'user=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      document.cookie = 'auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';

      // Use our unified logout function (handles NextAuth signOut and localStorage)
      await logout();

      // Reset component state
      setUser(null);
      setIsUserMenuOpen(false);
      setIsOpen(false);
    } catch (error) {
      console.error('Logout error:', error);
      // Fallback: clear everything manually
      localStorage.removeItem('auth');
      document.cookie = 'user=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      document.cookie = 'auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      setUser(null);
      setIsUserMenuOpen(false);
      setIsOpen(false);
      router.push('/auth/login');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const userMenuItems = [
    { name: 'Profile', href: '/account/profile', icon: User },
    { name: 'My Bookings', href: '/account/bookings', icon: Calendar },
    { name: 'Saved Experiences', href: '/account/saved', icon: Heart },
    // { name: 'Settings', href: '/account/settings', icon: Settings },
  ];

  return (
    <nav className="fixed w-full bg-white/90 backdrop-blur-sm shadow-sm z-50">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-xl-2">
            <Image
              src="/images/logo/mindset-mingle.webp"
              alt="MindsetMingle"
              width={150}
              height={150}
              className={`transition-all duration-1000 ${hasAnimated ? 'animate-pulse scale-110' : ''
                }`}
            />
          </Link>

          {/* Desktop Auth + Host Buttons (Right Side) */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <>
                {/* User Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setIsUserMenuOpen((v) => !v)}
                    className="flex items-center gap-2 text-gray-700 text-sm font-medium focus:outline-none hover:text-[#327d81]"
                  >
                    <User className="h-5 w-5" />
                    {user.name}
                    <svg className={`w-4 h-4 ml-1 transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M19 9l-7 7-7-7" /></svg>
                  </button>
                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-2 w-60 bg-white border border-gray-200 rounded-xl shadow-2xl z-50 animate-fade-in overflow-hidden">
                      <div className="py-2">
                        {userMenuItems.map((item) => (
                          <Link
                            key={item.name}
                            href={item.href}
                            className="flex items-center gap-3 px-5 py-3 text-gray-800 hover:bg-[#f0f7fa] transition-colors text-base font-medium group"
                          >
                            <item.icon className="h-5 w-5 text-[#327d81] group-hover:scale-110 transition-transform" />
                            {item.name}
                          </Link>
                        ))}
                        <button
                          className="flex items-center gap-3 w-full text-left px-5 py-3 text-[#327d81] hover:bg-[#e6f7f7] font-semibold transition-colors text-base"
                          onClick={() => router.push('/partner')}
                        >
                          <User className="h-5 w-5 text-[#327d81]" />
                          Become a Host
                        </button>
                        {['ADMIN', 'SUPER_ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'].includes(user.role) && (
                          <button
                            onClick={() => router.push('/admin/dashboard')}
                            className="flex items-center gap-3 w-full text-left px-5 py-3 text-gray-700 hover:bg-gray-100 font-semibold transition-colors text-base"
                          >
                            <Calendar className="h-5 w-5 text-[#327d81]" />
                            {user.role === 'HOST' ? 'Host Dashboard' : 'Admin'}
                          </button>
                        )}
                        <button
                          onClick={handleLogout}
                          disabled={isLoggingOut}
                          className="flex items-center gap-3 w-full text-left px-5 py-3 text-gray-600 hover:bg-gray-100 font-medium transition-colors text-base disabled:opacity-50"
                        >
                          <LogOut className="h-5 w-5 text-[#327d81]" />
                          {isLoggingOut ? 'Signing out...' : 'Sign out'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : isLoading ? (
              <>
                {/* Loading state - show placeholder to prevent flash */}
                <div className="flex items-center space-x-4">
                  <div className="bg-gray-200 animate-pulse px-4 py-2 rounded-lg">
                    <div className="h-4 w-16 bg-gray-300 rounded"></div>
                  </div>
                  <div className="bg-gray-200 animate-pulse px-4 py-2 rounded">
                    <div className="h-4 w-12 bg-gray-300 rounded"></div>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Become a Host Button */}
                <button
                  onClick={() => router.push('/auth/login?callbackUrl=/partner')}
                  className="bg-[#327d81] text-white px-4 py-2 rounded-lg hover:bg-[#2a6a6d] transition-colors"
                >
                  Become a Host
                </button>
                {/* Login Button */}
                <Link
                  href="/auth/login"
                  className="text-gray-600 hover:text-[#327d81] transition-colors px-4 py-2"
                  onMouseEnter={() => router.prefetch('/auth/login')}
                >
                  Login
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-gray-600 hover:text-[#327d81] focus:outline-none"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden bg-white shadow-lg absolute top-16 left-0 w-full z-40">
          <div className="px-4 py-3 space-y-3">
            {user ? (
              <>
                {/* User Welcome */}
                <div className="px-4 py-2 border-b border-gray-200">
                  <p className="text-sm text-gray-600">Welcome,</p>
                  <p className="font-medium text-gray-900">{user.name}</p>
                </div>

                {/* Become a Host */}
                <button
                  className="w-full text-center px-4 py-3 text-base font-medium bg-[#327d81] text-white rounded-lg hover:bg-[#2a6a6d] transition-colors"
                  onClick={() => {
                    setIsOpen(false);
                    router.push('/partner');
                  }}
                >
                  Become a Host
                </button>

                {/* Admin/Host Dashboard */}
                {['ADMIN', 'SUPER_ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'].includes(user.role) && (
                  <button
                    className="w-full text-center px-4 py-3 text-base font-medium bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                    onClick={() => {
                      setIsOpen(false);
                      router.push('/admin/dashboard');
                    }}
                  >
                    {user.role === 'HOST' ? 'Host Dashboard' : 'Admin Dashboard'}
                  </button>
                )}

                {/* User menu items */}
                {userMenuItems.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center px-4 py-2 rounded-md text-gray-700 hover:bg-gray-100"
                  >
                    <item.icon className="h-5 w-5 mr-3 text-gray-500" />
                    {item.name}
                  </Link>
                ))}

                {/* Sign out */}
                <button
                  onClick={() => {
                    handleLogout();
                    setIsOpen(false);
                  }}
                  disabled={isLoggingOut}
                  className="flex items-center w-full px-4 py-2 rounded-md text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                >
                  <LogOut className="h-5 w-5 mr-3 text-gray-500" />
                  {isLoggingOut ? 'Signing out...' : 'Sign out'}
                </button>
              </>
            ) : isLoading ? (
              <>
                {/* Loading state - mobile */}
                <div className="px-4 py-3 space-y-3">
                  <div className="bg-gray-200 animate-pulse rounded-lg p-4">
                    <div className="h-4 w-24 bg-gray-300 rounded mb-2"></div>
                    <div className="h-4 w-32 bg-gray-300 rounded"></div>
                  </div>
                  <div className="bg-gray-200 animate-pulse rounded-lg p-3">
                    <div className="h-4 w-20 bg-gray-300 rounded mx-auto"></div>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Login Button */}
                <Link
                  href="/auth/login"
                  onClick={() => setIsOpen(false)}
                  onMouseEnter={() => router.prefetch('/auth/login')}
                  className="block w-full text-center px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-100"
                >
                  Login
                </Link>

                {/* Become a Host */}
                <button
                  className="w-full text-center px-4 py-3 text-base font-medium bg-[#327d81] text-white rounded-lg hover:bg-[#2a6a6d] transition-colors"
                  onClick={() => {
                    setIsOpen(false);
                    router.push('/auth/login?callbackUrl=/partner');
                  }}
                >
                  Become a Host
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Dropdown animation style */}
      {isUserMenuOpen && (
        <style jsx>{`
          .animate-fade-in {
            animation: fadeIn 0.2s ease;
          }
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      )}
    </nav>
  );
}