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
              className={`transition-all duration-1000 ${hasAnimated ? 'animate-pulse scale-110' : ''
                }`}
            />
          </Link>

          {/* Desktop Auth + Host Buttons (Right Side) */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <>
                <button
                  onClick={() => {
                    if (user) {
                      router.push('/partner');
                    } else {
                      router.push('/auth/login?callbackUrl=/partner');
                    }
                  }}
                  className="bg-[#327d81] text-white px-4 py-2 rounded-lg hover:bg-[#2a6a6d] transition-colors"
                >
                  Become a Host
                </button>
                <button
                  onClick={handleLogout}
                  className="flex items-center text-gray-600 hover:text-[#327d81] transition-colors"
                >
                  <LogOut className="h-5 w-5 mr-2" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    if (user) {
                      router.push('/partner');
                    } else {
                      router.push('/auth/login?callbackUrl=/partner');
                    }
                  }}
                  className="bg-[#327d81] text-white px-4 py-2 rounded-lg hover:bg-[#2a6a6d] transition-colors"
                >
                  Become a Host
                </button>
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
{/* Mobile Menu */}
{isOpen && (
  <div className="md:hidden bg-white shadow-lg absolute top-16 left-0 w-full z-40">
    <div className="px-4 py-3 space-y-3">
      {/* Become a Host */}
      <button
        className="w-full text-center px-4 py-3 text-base font-medium bg-[#327d81] text-white rounded-lg hover:bg-[#2a6a6d] transition-colors"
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

      {user ? (
        <>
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
            className="flex items-center w-full px-4 py-2 rounded-md text-gray-700 hover:bg-gray-100"
          >
            <LogOut className="h-5 w-5 mr-3 text-gray-500" />
            Sign out
          </button>
        </>
      ) : (
        <div className="space-y-2">
          <Link
            href="/auth/login"
            onClick={() => setIsOpen(false)}
            className="block w-full text-center px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-100"
          >
            Login
          </Link>
          <Link
            href="/auth/signup"
            onClick={() => setIsOpen(false)}
            className="block w-full text-center px-4 py-2 bg-[#327d81] text-white rounded-lg hover:bg-[#2a6a6d] transition-colors"
          >
            Sign Up
          </Link>
        </div>
      )}
    </div>
  </div>
)}
    </nav>

  );
} 