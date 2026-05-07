'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Menu, X, User, LogOut, Calendar, Heart, Banknote } from 'lucide-react';
import { useLogout } from '@/hooks/useLogout';
import { useAuthSync } from '@/hooks/useAuthSync';
import { createPortal } from 'react-dom';
import Image from 'next/image';

function getUserFromLocalStorage() {
  if (typeof window === 'undefined') return null;
  try {
    const authData = localStorage.getItem('auth');
    if (authData) {
      const parsed = JSON.parse(authData);
      if (!parsed.isAuthenticated || !parsed.user) return null;
      return {
        ...parsed.user,
        role: parsed.role ?? parsed.user.role,
      };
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
  const userMenuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const logout = useLogout();
  const { session, status, isLoading } = useAuthSync(); // Use our auth sync hook

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }

    if (isUserMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isUserMenuOpen]);

  useEffect(() => {
    // Check for user from multiple sources
    const checkUser = () => {
      // Priority: NextAuth session > localStorage > cookie
      if (session?.user) {
        setUser((prev: any) => {
          // Only update if user actually changed to prevent infinite loop
          if (JSON.stringify(prev) !== JSON.stringify(session.user)) {
            return session.user;
          }
          return prev;
        });
      } else {
        const localStorageUser = getUserFromLocalStorage();
        const cookieUser = getUserFromCookie();
        const newUser = localStorageUser || cookieUser;
        setUser((prev: any) => {
          // Only update if user actually changed to prevent infinite loop
          if (JSON.stringify(prev) !== JSON.stringify(newUser)) {
            return newUser;
          }
          return prev;
        });
      }
    };

    checkUser();

    // Check if animation has already played
    const animationPlayed = localStorage.getItem('logoAnimationPlayed');
    if (!animationPlayed) {
      setHasAnimated(true);
      localStorage.setItem('logoAnimationPlayed', 'true');
    }

    // Listen for auth changes less frequently to prevent performance issues
    const interval = setInterval(checkUser, 3000); // Changed from 1000ms to 3000ms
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
      // Use our unified logout function (handles NextAuth signOut and localStorage)
      await logout();

      // Force clear cookies manually
      document.cookie = 'user=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      document.cookie = 'auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';

      // Clear localStorage
      localStorage.removeItem('auth');

      // Reset component state
      setUser(null);
      setIsUserMenuOpen(false);
      setIsOpen(false);

      // Force page reload to ensure clean state
      window.location.href = '/';
    } catch (error) {
      console.error('Logout error:', error);
      // Fallback: clear everything manually
      localStorage.removeItem('auth');
      document.cookie = 'user=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      document.cookie = 'auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      setUser(null);
      setIsUserMenuOpen(false);
      setIsOpen(false);
      window.location.href = '/';
    } finally {
      setIsLoggingOut(false);
    }
  };


  const [statusModal, setStatusModal] = useState<{ isOpen: boolean; type: 'PENDING' | 'REJECTED' | null }>({
    isOpen: false,
    type: null
  });

  const handleBecomeHostClick = () => {
    if (!user) {
      router.push('/auth/login?callbackUrl=/partner');
      return;
    }

    if (user.approvalStatus === 'PENDING') {
      setStatusModal({ isOpen: true, type: 'PENDING' });
    } else if (user.approvalStatus === 'REJECTED') {
      setStatusModal({ isOpen: true, type: 'REJECTED' });
    } else if (user.approvalStatus === 'APPROVED') {
      // Should be hidden, but if clicked somehow, redirect to dashboard or do nothing
      router.push('/admin/dashboard');
    } else {
      // No status or new user
      router.push('/partner');
    }
    setIsOpen(false);
    setIsUserMenuOpen(false);
  };

  // Filter menu items based on user role
  const userMenuItems = [
    { name: 'Profile', href: '/account/profile', icon: User },
    { name: 'My Bookings', href: '/account/bookings', icon: Calendar },
    { name: 'Saved Experiences', href: '/account/saved', icon: Heart },
    ...(user && user.role !== 'CUSTOMER' && !['ADMIN', 'SUPER_ADMIN'].includes(user.role) ? [{ name: 'Commissions', href: '/account/commissions', icon: Banknote }] : []),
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
              width={160}
              height={40}
              style={{ height: 'auto' }}
              className={`transition-all duration-1000 ${hasAnimated ? 'animate-pulse scale-110' : ''
                }`}
              priority
            />
          </Link>

          {/* Desktop Auth + Host Buttons (Right Side) */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <>
                {/* User Dropdown */}
                <div className="relative" ref={userMenuRef}>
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
                          <button
                            key={item.name}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              console.log('[Navigation] Clicked menu item:', item.name, 'href:', item.href);
                              setIsUserMenuOpen(false);
                              console.log('[Navigation] Navigating to:', item.href);
                              router.push(item.href);
                            }}
                            className="flex items-center gap-3 w-full text-left px-5 py-3 text-gray-800 hover:bg-[#f0f7fa] transition-colors text-base font-medium group"
                          >
                            <item.icon className="h-5 w-5 text-[#327d81] group-hover:scale-110 transition-transform" />
                            {item.name}
                          </button>
                        ))}
                        {user.approvalStatus !== 'APPROVED' && !['ADMIN', 'SUPER_ADMIN'].includes(user.role) && (
                          <button
                            className="flex items-center gap-3 w-full text-left px-5 py-3 text-[#327d81] hover:bg-[#e6f7f7] font-semibold transition-colors text-base"
                            onClick={handleBecomeHostClick}
                          >
                            <User className="h-5 w-5 text-[#327d81]" />
                            Become a Host
                          </button>
                        )}
                        {(['ADMIN', 'SUPER_ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER'].includes(user.role) || (user.role === 'HOST' && user.approvalStatus === 'APPROVED')) && (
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
                {user.approvalStatus !== 'APPROVED' && !['ADMIN', 'SUPER_ADMIN'].includes(user.role) && (
                  <button
                    className="w-full text-center px-4 py-3 text-base font-medium bg-[#327d81] text-white rounded-lg hover:bg-[#2a6a6d] transition-colors"
                    onClick={handleBecomeHostClick}
                  >
                    Become a Host
                  </button>
                )}

                {/* Admin/Host Dashboard */}
                {(['ADMIN', 'SUPER_ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER'].includes(user.role) || (user.role === 'HOST' && user.approvalStatus === 'APPROVED')) && (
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
                  <button
                    key={item.name}
                    onClick={() => {
                      setIsOpen(false);
                      router.push(item.href);
                    }}
                    className="flex items-center w-full px-4 py-2 rounded-md text-gray-700 hover:bg-gray-100"
                  >
                    <item.icon className="h-5 w-5 mr-3 text-gray-500" />
                    {item.name}
                  </button>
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

      {/* Dropdown and Modal animations */}
      {/* We keep the style tag for keyframes, but use Tailwind for transitions where possible */}
      {(isUserMenuOpen || statusModal.isOpen) && (
        <style jsx>{`
          .animate-fade-in {
            animation: fadeIn 0.2s ease-out forwards;
          }
          .animate-scale-in {
            animation: scaleIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          @keyframes scaleIn {
            from { opacity: 0; transform: scale(0.95) translateY(10px); }
            to { opacity: 1; transform: scale(1) translateY(0); }
          }
        `}</style>
      )}

      {/* Status Modal */}
      {/* Status Modal - Rendered in Portal to escape Navigation stacking context */}
      {statusModal.isOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
            onClick={() => setStatusModal({ ...statusModal, isOpen: false })}
          ></div>

          {/* Modal Content */}
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-auto relative z-10 animate-scale-in border border-gray-100">
            <button
              onClick={() => setStatusModal({ ...statusModal, isOpen: false })}
              className="absolute top-4 right-4 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center pt-2">
              {statusModal.type === 'PENDING' ? (
                <>
                  <div className="mx-auto flex items-center justify-center h-20 w-20 rounded-full bg-yellow-50 mb-6 shadow-sm ring-8 ring-yellow-50/50">
                    <svg className="h-10 w-10 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3 tracking-tight">Application Pending</h3>
                  <p className="text-gray-500 mb-8 leading-relaxed text-base">
                    Your application to become a host is currently under review by our team.
                    We will notify you via email as soon as a decision has been made.
                  </p>
                  <button
                    type="button"
                    className="w-full inline-flex justify-center rounded-xl border border-transparent shadow-lg shadow-teal-500/20 px-6 py-3.5 bg-[#327d81] text-base font-semibold text-white hover:bg-[#2a6a6d] hover:-translate-y-0.5 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#327d81]"
                    onClick={() => setStatusModal({ ...statusModal, isOpen: false })}
                  >
                    Okay, got it
                  </button>
                </>
              ) : (
                <>
                  <div className="mx-auto flex items-center justify-center h-20 w-20 rounded-full bg-red-50 mb-6 shadow-sm ring-8 ring-red-50/50">
                    <svg className="h-10 w-10 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3 tracking-tight">Application Rejected</h3>
                  <p className="text-gray-500 mb-8 leading-relaxed text-base">
                    We&apos;re sorry, but your host application was not approved at this time.
                    Don&apos;t worry though - you can review your details and apply again!
                  </p>
                  <div className="flex flex-col gap-3">
                    <button
                      type="button"
                      className="w-full inline-flex justify-center rounded-xl border border-transparent shadow-lg shadow-teal-500/20 px-6 py-3.5 bg-[#327d81] text-base font-semibold text-white hover:bg-[#2a6a6d] hover:-translate-y-0.5 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#327d81]"
                      onClick={() => {
                        setStatusModal({ ...statusModal, isOpen: false });
                        router.push('/partner');
                      }}
                    >
                      Apply Again
                    </button>
                    <button
                      type="button"
                      className="w-full inline-flex justify-center rounded-xl border border-gray-200 px-6 py-3.5 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-200"
                      onClick={() => setStatusModal({ ...statusModal, isOpen: false })}
                    >
                      Close
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </nav>
  );
}