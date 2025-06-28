'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  MapPin,
  Heart,
  Settings,
  LogOut,
  Package,
} from 'lucide-react';

export default function CustomerDashboard() {
  const router = useRouter();
  const [userData, setUserData] = useState({
    name: 'John Doe',
    email: 'customer@mindset-mingle.com',
    upcomingTrips: 2,
    savedExperiences: 5,
    completedTrips: 3,
  });

  useEffect(() => {
    // Check if user is authenticated and is a customer
    const isAuthenticated = localStorage.getItem('isAuthenticated');
    const userRole = localStorage.getItem('userRole');

    if (!isAuthenticated || userRole !== 'customer') {
      router.push('/auth/login');
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('userRole');
    router.push('/');
  };

  const dashboardItems = [
    {
      title: 'Upcoming Trips',
      value: userData.upcomingTrips,
      icon: Calendar,
      color: 'bg-blue-500',
      href: '/dashboard/trips',
    },
    {
      title: 'Saved Experiences',
      value: userData.savedExperiences,
      icon: Heart,
      color: 'bg-red-500',
      href: '/dashboard/saved',
    },
    {
      title: 'Completed Trips',
      value: userData.completedTrips,
      icon: Package,
      color: 'bg-green-500',
      href: '/dashboard/history',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-900">My Dashboard</h1>
            <div className="flex items-center space-x-4">
              <button
                onClick={handleLogout}
                className="flex items-center text-gray-600 hover:text-gray-900"
              >
                <LogOut className="w-5 h-5 mr-2" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Welcome back, {userData.name}!
          </h2>
          <p className="text-gray-600">
            Manage your trips, saved experiences, and account settings.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {dashboardItems.map((item) => (
            <div
              key={item.title}
              className="bg-white rounded-lg shadow p-6 cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => router.push(item.href)}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">{item.title}</p>
                  <p className="text-2xl font-semibold mt-1">{item.value}</p>
                </div>
                <div className={`${item.color} p-3 rounded-full`}>
                  <item.icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <button
              onClick={() => router.push('/explore')}
              className="flex items-center p-4 border rounded-lg hover:bg-gray-50"
            >
              <MapPin className="w-5 h-5 text-blue-500 mr-3" />
              <span>Explore New Experiences</span>
            </button>
            <button
              onClick={() => router.push('/dashboard/settings')}
              className="flex items-center p-4 border rounded-lg hover:bg-gray-50"
            >
              <Settings className="w-5 h-5 text-gray-500 mr-3" />
              <span>Account Settings</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
} 