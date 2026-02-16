'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import withAuth, { withAdminAuth, withHostOrAdminAuth } from '@/components/withAuth';

import {
  Users,
  Calendar,
  MapPin,
  TrendingUp,
  DollarSign,
  Star,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw
} from 'lucide-react';

function AdminDashboard() {
  const { data: session, status } = useSession();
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
  const [refreshing, setRefreshing] = useState(false);
  const [currentRole, setCurrentRole] = useState<string | null>(null);

  const fetchStats = async () => {
    setRefreshing(true);
    try {
      // Get user info from NextAuth session or localStorage
      let userId = '';
      let userRole = '';

      // Method 1: Check NextAuth session
      if (session?.user?.id && session?.user?.role) {
        userId = session.user.id;
        userRole = session.user.role;
      } else {
        // Method 2: Check localStorage for custom JWT auth
        if (typeof window !== 'undefined') {
          const authData = localStorage.getItem('auth');
          if (authData) {
            try {
              const userData = JSON.parse(authData);
              userId = userData.user?.id || '';
              userRole = userData.role || '';
            } catch (e) {
              console.error('Error parsing auth data:', e);
            }
          }
        }
      }

      // Build query parameters
      const params = new URLSearchParams();
      if (userId) params.append('userId', userId);
      if (userRole) params.append('userRole', userRole);

      const res = await fetch(`/api/admin/analytics?${params.toString()}`);
      const data = await res.json();

      if (data.error) {
        console.error('Analytics API error:', data.error);
        return;
      }

      setStats({
        totalUsers: data.overview?.totalUsers || 0,
        activeBookings: data.overview?.totalBookings || 0,
        totalLocations: data.overview?.totalLocations || 0,
        revenue: data.overview?.totalRevenue || 0,
        averageRating: data.overview?.averageRating || 0,
        growthRate: 0 // You can calculate or fetch this if available
      });
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    // Wait for NextAuth session to load
    if (status === 'loading') {
      console.log('Session loading...');
      return;
    }

    let userRole = null;

    // Method 1: Check NextAuth session (for Google OAuth login)
    if (session?.user?.role) {
      console.log('Using NextAuth session, role:', session.user.role);
      userRole = session.user.role;
    }
    // Method 2: Check localStorage (for custom email/password login)
    else {
      const authStr = localStorage.getItem('auth');
      console.log('Auth check - localStorage auth:', authStr);

      if (authStr) {
        try {
          const auth = JSON.parse(authStr);
          console.log('Parsed auth data:', auth);
          userRole = auth.role;
          console.log('User role from localStorage:', userRole);
        } catch (error) {
          console.error('Error parsing auth data:', error);
        }
      }
    }

    // If no auth found anywhere, redirect to login
    if (!userRole) {
      console.log('No auth found, redirecting to login');
      router.push('/auth/login');
      return;
    }

    // Check if user has admin privileges
    const allowedRoles = ['ADMIN', 'SUPER_ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'];
    if (!allowedRoles.includes(userRole)) {
      console.log('Role not allowed, redirecting to home. Role:', userRole);
      router.push('/');
      return;
    }

    setCurrentRole(userRole);
    console.log('Auth check passed, user is authorized');

    // Fetch analytics overview from API
    fetchStats();

    // Set up auto-refresh every 30 seconds
    const interval = setInterval(fetchStats, 30000);

    return () => clearInterval(interval);
  }, [router, session, status]);

  const handleRefresh = () => {
    fetchStats();
  };

  return (
    <div className="p-6">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {stats.growthRate === 0 && stats.totalUsers === 0 ? 'Dashboard' : 'Admin Dashboard'}
          </h1>
          <p className="text-gray-600">Welcome back! Here's what's happening with your platform.</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {/* Total Users - Hide for HOST */}
        {!['HOST'].includes(currentRole as string) && (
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
        )}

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

        {/* Total Locations - Hide for HOST */}
        {!['HOST'].includes(currentRole as string) && (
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
        )}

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

        {/* Platform Growth - Hide for HOST */}
        {!['HOST'].includes(currentRole as string) && (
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
        )}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {!['HOST'].includes(currentRole as string) && (
            <button
              onClick={() => router.push('/admin/users')}
              className="flex items-center justify-center p-4 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <Users className="h-5 w-5 mr-2" />
              Manage Users
            </button>
          )}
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

export default withHostOrAdminAuth(AdminDashboard);