'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Menu, X, User, LogOut, Settings, Calendar, Heart } from 'lucide-react';
import Image from 'next/image';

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
  const router = useRouter();

  useEffect(() => {
    // Check user cookie on mount
    setUser(getUserFromCookie());

    // Check if animation has already played
    const animationPlayed = localStorage.getItem('logoAnimationPlayed');
    if (!animationPlayed) {
      setHasAnimated(true);
      localStorage.setItem('logoAnimationPlayed', 'true');
    }

    // Listen for cookie changes (e.g., login/logout in another tab)
    const interval = setInterval(() => {
      setUser(getUserFromCookie());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    // Clear user cookie
    document.cookie = 'user=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    
    // Clear auth data from localStorage
    localStorage.removeItem('auth');
    
    // Reset user state
    setUser(null);
    setIsUserMenuOpen(false);
    
    // Redirect to home page
    router.push('/');
  };

  const userMenuItems = [
    { name: 'Profile', href: '/account/profile', icon: User },
    { name: 'My Bookings', href: '/account/bookings', icon: Calendar },
    { name: 'Saved Experiences', href: '/account/saved', icon: Heart },
    { name: 'Settings', href: '/account/settings', icon: Settings },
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
              className={`transition-all duration-1000 ${
                hasAnimated 
                  ? 'animate-pulse scale-110' 
                  : ''
              }`}
            />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <Link href="/" className="text-gray-600 hover:text-[#327d81] transition-colors">
              Home
            </Link>
            <Link href="/explore" className="text-gray-600 hover:text-[#327d81] transition-colors">
              Explore
            </Link>
            <button
              className="text-gray-600 hover:text-[#327d81] transition-colors"
              onClick={() => {
                if (user) {
                  router.push('/partner');
                } else {
                  router.push('/auth/login?callbackUrl=/partner');
                }
              }}
            >
              Become a Host
            </button>
          </div>

          {/* Desktop Auth Buttons / User Menu */}
          <div className="hidden md:flex items-center">
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center space-x-2 text-gray-600 hover:text-[#327d81] transition-colors"
                >
                  <User className="h-6 w-6" />
                  <span>{user.name}</span>
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 ring-1 ring-black ring-opacity-5">
                    {userMenuItems.map((item) => (
                      <Link
                        key={item.name}
                        href={item.href}
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => setIsUserMenuOpen(false)}
                      >
                        <item.icon className="h-5 w-5 mr-2" />
                        {item.name}
                      </Link>
                    ))}
                    <button
                      onClick={handleLogout}
                      className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <LogOut className="h-5 w-5 mr-2" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-4">
                <Link
                  href="/auth/login"
                  className="text-gray-600 hover:text-[#327d81] transition-colors"
                >
                  Login
                </Link>
                <Link
                  href="/auth/signup"
                  className="bg-[#327d81] text-white px-4 py-2 rounded-lg hover:bg-[#2a6a6d] transition-colors"
                >
                  Sign Up
                </Link>
              </div>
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
        <div className="md:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            <Link
              href="/"
              className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-[#327d81]"
              onClick={() => setIsOpen(false)}
            >
              Home
            </Link>
            <Link
              href="/explore"
              className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-[#327d81]"
              onClick={() => setIsOpen(false)}
            >
              Explore
            </Link>
            <button
              className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-[#327d81]"
              onClick={() => {
                setIsOpen(false);
                if (user) {
                  router.push('/partner');
                } else {
                  router.push('/auth/login?callbackUrl=/partner');
                }
              }}
            >
              Become a Host
            </button>
          </div>

          <div className="pt-4 pb-3 border-t border-gray-200">
            {user ? (
              <div className="space-y-1">
                <div className="px-4 py-2">
                  <p className="text-base font-medium text-gray-800">{user.name}</p>
                  <p className="text-sm font-medium text-gray-500">{user.email}</p>
                </div>
                {userMenuItems.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="flex items-center px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                    onClick={() => setIsOpen(false)}
                  >
                    <item.icon className="h-5 w-5 mr-2" />
                    {item.name}
                  </Link>
                ))}
                <button
                  onClick={() => {
                    handleLogout();
                    setIsOpen(false);
                  }}
                  className="flex items-center w-full px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                >
                  <LogOut className="h-5 w-5 mr-2" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                <Link
                  href="/auth/login"
                  className="block px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                  onClick={() => setIsOpen(false)}
                >
                  Sign in
                </Link>
                <Link
                  href="/auth/signup"
                  className="block px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                  onClick={() => setIsOpen(false)}
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
} 