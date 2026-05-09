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
  Star,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw
} from 'lucide-react';
import { CURRENCY_SYMBOL } from "@/lib/constants";

function AdminDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [stats, setStats] = useState({
    totalUsers: 0,
    experienceBookings: 0,
    eventBookings: 0,
    totalLocations: 0,
    revenue: 0,
    averageRating: 0,
    growthRate: 0
  });
  const [recentBookings, setRecentBookings] = useState<any[]>([]);
  const [topExperiences, setTopExperiences] = useState<any[]>([]);
  const [topEvents, setTopEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentRole, setCurrentRole] = useState<string | null>(null);

  const fetchStats = async () => {
    setRefreshing(true);
    try {
      // Get user info from NextAuth session or localStorage
      let userId = '';
      let userRole = '';

      if (session?.user?.id && session?.user?.role) {
        userId = session.user.id;
        userRole = session.user.role;
      } else {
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
        experienceBookings: data.overview?.experienceBookings || 0,
        eventBookings: data.overview?.eventBookings || 0,
        totalLocations: data.overview?.totalLocations || 0,
        revenue: data.overview?.totalRevenue || 0,
        averageRating: data.overview?.averageRating || 0,
        growthRate: 0
      });
      setRecentBookings(data.recentBookings || []);
      setTopExperiences(data.topExperiences || []);
      setTopEvents(data.topEvents || []);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'loading') return;

    let userRole = null;
    if (session?.user?.role) {
      userRole = session.user.role;
    } else {
      const authStr = localStorage.getItem('auth');
      if (authStr) {
        try {
          const auth = JSON.parse(authStr);
          userRole = auth.role;
        } catch (error) {}
      }
    }

    if (!userRole) {
      router.push('/auth/login');
      return;
    }
    
    setCurrentRole(userRole);
    fetchStats();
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
            {currentRole === 'HOST' ? 'Host Dashboard' : 'Admin Dashboard'}
          </h1>
          <p className="text-gray-600">Welcome back! Here's what's happening with your platform.</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center px-4 py-2 bg-[#327D81] text-white rounded-md hover:bg-[#2a696d] disabled:opacity-50 transition-colors shadow-sm"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Total Users - Hide for HOST */}
        {!['HOST', 'SUBLOCATION_PARTNER'].includes(currentRole as string) && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Users</p>
                <p className="text-2xl font-semibold text-gray-900">{loading ? '...' : stats.totalUsers}</p>
              </div>
              <div className="p-3 bg-blue-50 rounded-lg">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>
        )}

        {/* Experience Bookings */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Experience Bookings</p>
              <p className="text-2xl font-semibold text-gray-900">{loading ? '...' : stats.experienceBookings}</p>
            </div>
            <div className="p-3 bg-emerald-50 rounded-lg">
              <Calendar className="h-6 w-6 text-emerald-600" />
            </div>
          </div>
        </div>

        {/* Event Bookings */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Event Bookings</p>
              <p className="text-2xl font-semibold text-gray-900">{loading ? '...' : stats.eventBookings}</p>
            </div>
            <div className="p-3 bg-indigo-50 rounded-lg">
              <Activity className="h-6 w-6 text-indigo-600" />
            </div>
          </div>
        </div>

        {/* Revenue */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Revenue</p>
              <p className="text-2xl font-semibold text-gray-900">{loading ? '...' : `${CURRENCY_SYMBOL}${stats.revenue.toLocaleString()}`}</p>
            </div>
            <div className="p-3 bg-yellow-50 rounded-lg">
              <TrendingUp className="h-6 w-6 text-yellow-600" />
            </div>
          </div>
        </div>
      </div>



      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
        {/* Recent Bookings */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900">Recent Bookings</h2>
            <button onClick={() => router.push('/admin/bookings')} className="text-sm text-blue-600 hover:text-blue-700 font-medium">View All</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 text-xs uppercase text-gray-500 font-semibold">
                  <th className="px-6 py-3">User</th>
                  <th className="px-6 py-3">Experience</th>
                  <th className="px-6 py-3">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading || refreshing ? (
                  <tr>
                    <td colSpan={3} className="px-6 py-10 text-center text-gray-400">
                      <div className="flex items-center justify-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Loading data...
                      </div>
                    </td>
                  </tr>
                ) : recentBookings.length > 0 ? recentBookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{booking.user}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{booking.experience}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-blue-600">{CURRENCY_SYMBOL}{booking.amount.toLocaleString()}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={3} className="px-6 py-10 text-center text-gray-400">No recent bookings</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Experiences */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900">Top Experiences</h2>
            <button onClick={() => router.push('/admin/experiences')} className="text-sm text-blue-600 hover:text-blue-700 font-medium">View All</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 text-xs uppercase text-gray-500 font-semibold">
                  <th className="px-6 py-3">Experience</th>
                  <th className="px-6 py-3">Bookings</th>
                  <th className="px-6 py-3">Revenue</th>
                  <th className="px-6 py-3">Earnings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading || refreshing ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center text-gray-400">
                      <div className="flex items-center justify-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Loading data...
                      </div>
                    </td>
                  </tr>
                ) : topExperiences.length > 0 ? topExperiences.map((exp) => (
                  <tr key={exp.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{exp.title}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{exp.bookings}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-green-600">{CURRENCY_SYMBOL}{exp.revenue.toLocaleString()}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-blue-600">{CURRENCY_SYMBOL}{exp.earnings.toLocaleString()}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center text-gray-400">No experiences found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default withHostOrAdminAuth(AdminDashboard);