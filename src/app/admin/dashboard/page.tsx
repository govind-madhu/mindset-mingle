'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  Calendar,
  MapPin,
  TrendingUp,
  DollarSign,
  Star,
  Activity,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeBookings: 0, // This will be set to totalBookings from API for now
    totalLocations: 0,
    revenue: 0,
    averageRating: 0,
    growthRate: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is admin
    const auth = localStorage.getItem('auth');
    if (!auth) {
      router.push('/auth/login');
      return;
    }
    const { role } = JSON.parse(auth);
    console.log('User role:', role);
    if (role === 'CUSTOMER') {
      router.push('/');
    }

    // Fetch analytics overview from API
    const fetchStats = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/admin/analytics'); 
        const data = await res.json();
        setStats({
          totalUsers: data.overview.totalUsers,
          activeBookings: data.overview.totalBookings, // or use a separate field if available
          totalLocations: data.overview.totalLocations,
          revenue: data.overview.totalRevenue,
          averageRating: data.overview.averageRating,
          growthRate: 0 // You can calculate or fetch this if available
        });
      } catch (error) {
        console.error('Failed to fetch analytics:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [router]);

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600">Welcome back! Here's what's happening with your platform.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {/* Total Users */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Users</p>
              <p className="text-2xl font-semibold text-gray-900">{loading ? '...' : stats.totalUsers}</p> 
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <Users className="h-6 w-6 text-blue-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-green-600 flex items-center">
              <ArrowUpRight className="h-4 w-4 mr-1" />
              12%
            </span>
            <span className="text-gray-600 ml-2">from last month</span>
          </div>
        </div>

        {/* Active Bookings */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Bookings</p>
              <p className="text-2xl font-semibold text-gray-900">{loading ? '...' : stats.activeBookings}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <Calendar className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-green-600 flex items-center">
              <ArrowUpRight className="h-4 w-4 mr-1" />
              8%
            </span>
            <span className="text-gray-600 ml-2">from last week</span>
          </div>
        </div>

        {/* Total Locations */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Locations</p>
              <p className="text-2xl font-semibold text-gray-900">{loading ? '...' : stats.totalLocations}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <MapPin className="h-6 w-6 text-purple-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-green-600 flex items-center">
              <ArrowUpRight className="h-4 w-4 mr-1" />
              3 new
            </span>
            <span className="text-gray-600 ml-2">this month</span>
          </div>
        </div>

        {/* Revenue */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Revenue</p>
              <p className="text-2xl font-semibold text-gray-900">{loading ? '...' : `$${stats.revenue.toLocaleString()}`}</p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-full">
              <DollarSign className="h-6 w-6 text-yellow-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-green-600 flex items-center">
              <ArrowUpRight className="h-4 w-4 mr-1" />
              {stats.growthRate}%
            </span>
            <span className="text-gray-600 ml-2">from last month</span>
          </div>
        </div>

        {/* Average Rating */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Average Rating</p>
              <p className="text-2xl font-semibold text-gray-900">{loading ? '...' : stats.averageRating}</p>
            </div>
            <div className="p-3 bg-pink-100 rounded-full">
              <Star className="h-6 w-6 text-pink-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-green-600 flex items-center">
              <ArrowUpRight className="h-4 w-4 mr-1" />
              0.2
            </span>
            <span className="text-gray-600 ml-2">from last month</span>
          </div>
        </div>

        {/* Platform Growth */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Platform Growth</p>
              <p className="text-2xl font-semibold text-gray-900">{loading ? '...' : `${stats.growthRate}%`}</p>
            </div>
            <div className="p-3 bg-indigo-100 rounded-full">
              <Activity className="h-6 w-6 text-indigo-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-green-600 flex items-center">
              <ArrowUpRight className="h-4 w-4 mr-1" />
              5%
            </span>
            <span className="text-gray-600 ml-2">from last month</span>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={() => router.push('/admin/users')}
            className="flex items-center justify-center p-4 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
          >
            <Users className="h-5 w-5 mr-2" />
            Manage Users
          </button>
          <button
            onClick={() => router.push('/admin/bookings')}
            className="flex items-center justify-center p-4 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors"
          >
            <Calendar className="h-5 w-5 mr-2" />
            View Bookings
          </button>
          <button
            onClick={() => router.push('/admin/experiences')}
            className="flex items-center justify-center p-4 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors"
          >
            <MapPin className="h-5 w-5 mr-2" />
            Manage Experiences
          </button>
          <button
            onClick={() => router.push('/admin/analytics')}
            className="flex items-center justify-center p-4 bg-yellow-50 text-yellow-600 rounded-lg hover:bg-yellow-100 transition-colors"
          >
            <TrendingUp className="h-5 w-5 mr-2" />
            View Analytics
          </button>
        </div>
      </div>
    </div>
  );
}