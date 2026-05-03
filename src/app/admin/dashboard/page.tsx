'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import withAuth, { withAdminAuth, withHostOrAdminAuth } from '@/components/withAuth';
import { useAuthSync } from '@/hooks/useAuthSync';
import { getClientAuthUser } from '@/lib/clientAuth';

import {
  Users,
  Calendar,
  TrendingUp,
  Activity,
  RefreshCw,
  Sparkles,
  Wallet
} from 'lucide-react';
import { CURRENCY_SYMBOL } from "@/lib/constants";

function AdminDashboard() {
  const { session, status } = useAuthSync();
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
      const authUser = getClientAuthUser({ sessionUser: session?.user || null });
      const userId = authUser?.id || '';
      const userRole = authUser?.role || '';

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

    const userRole = getClientAuthUser({ sessionUser: session?.user || null })?.role || null;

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
    <div className="p-4 sm:p-6">
      <section className="mb-8 overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#13294B] via-[#18345e] to-[#327D81] text-white shadow-[0_25px_70px_rgba(19,41,75,0.2)]">
        <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white/90 backdrop-blur">
              <Sparkles className="h-4 w-4" />
              Platform snapshot
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {currentRole === 'HOST' ? 'Host Dashboard' : 'Admin Dashboard'}
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-white/80 sm:text-base">
              A quick view of bookings, revenue, and what is moving through the platform right now.
            </p>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center justify-center rounded-full bg-white/14 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 disabled:opacity-60"
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh data'}
          </button>
        </div>
      </section>

      <div className="mb-8 flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {currentRole === 'HOST' ? 'Host Dashboard' : 'Admin Dashboard'}
          </h2>
          <p className="text-gray-600">Welcome back! Here's what's happening with your platform.</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Total Users - Hide for HOST */}
        {!['HOST', 'SUBLOCATION_PARTNER'].includes(currentRole as string) && (
          <div className="rounded-[1.5rem] border border-blue-100 bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Users</p>
                <p className="text-3xl font-semibold text-gray-900">{loading ? '...' : stats.totalUsers}</p>
              </div>
              <div className="rounded-2xl bg-blue-50 p-3">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>
        )}

        {/* Experience Bookings */}
        <div className="rounded-[1.5rem] border border-emerald-100 bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Experience Bookings</p>
              <p className="text-3xl font-semibold text-gray-900">{loading ? '...' : stats.experienceBookings}</p>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-3">
              <Calendar className="h-6 w-6 text-emerald-600" />
            </div>
          </div>
        </div>

        {/* Event Bookings */}
        <div className="rounded-[1.5rem] border border-indigo-100 bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Event Bookings</p>
              <p className="text-3xl font-semibold text-gray-900">{loading ? '...' : stats.eventBookings}</p>
            </div>
            <div className="rounded-2xl bg-indigo-50 p-3">
              <Activity className="h-6 w-6 text-indigo-600" />
            </div>
          </div>
        </div>

        {/* Revenue */}
        <div className="rounded-[1.5rem] border border-amber-100 bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Revenue</p>
              <p className="text-3xl font-semibold text-gray-900">{loading ? '...' : `${CURRENCY_SYMBOL}${stats.revenue.toLocaleString()}`}</p>
            </div>
            <div className="rounded-2xl bg-amber-50 p-3">
              <Wallet className="h-6 w-6 text-amber-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
        {/* Recent Bookings */}
        <div className="overflow-hidden rounded-[1.5rem] border border-gray-100 bg-white shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
          <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
            <h2 className="text-lg font-semibold text-gray-900">Recent Bookings</h2>
            <button onClick={() => router.push('/admin/bookings')} className="text-sm text-blue-600 hover:text-blue-700 font-medium">View All</button>
          </div>
          <div className="sm:hidden divide-y divide-gray-100">
            {recentBookings.length > 0 ? recentBookings.map((booking) => (
              <div key={booking.id} className="px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{booking.user}</p>
                    <p className="text-xs text-gray-500 truncate">{booking.experience}</p>
                  </div>
                  <p className="text-sm font-semibold text-blue-600 whitespace-nowrap">{CURRENCY_SYMBOL}{booking.amount.toLocaleString()}</p>
                </div>
              </div>
            )) : (
              <div className="px-4 py-10 text-center text-gray-400">No recent bookings</div>
            )}
          </div>

          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 text-xs uppercase text-gray-500 font-semibold">
                  <th className="px-6 py-3">User</th>
                  <th className="px-6 py-3">Experience</th>
                  <th className="px-6 py-3">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentBookings.length > 0 ? recentBookings.map((booking) => (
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
        <div className="overflow-hidden rounded-[1.5rem] border border-gray-100 bg-white shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
          <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
            <h2 className="text-lg font-semibold text-gray-900">Top Experiences</h2>
            <button onClick={() => router.push('/admin/experiences')} className="text-sm text-blue-600 hover:text-blue-700 font-medium">View All</button>
          </div>
          <div className="sm:hidden divide-y divide-gray-100">
            {topExperiences.length > 0 ? topExperiences.map((exp) => (
              <div key={exp.id} className="px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{exp.title}</p>
                    <p className="text-xs text-gray-500">{exp.bookings} bookings</p>
                  </div>
                  <p className="text-sm font-semibold text-green-600 whitespace-nowrap">{CURRENCY_SYMBOL}{exp.revenue.toLocaleString()}</p>
                </div>
              </div>
            )) : (
              <div className="px-4 py-10 text-center text-gray-400">No experiences found</div>
            )}
          </div>

          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 text-xs uppercase text-gray-500 font-semibold">
                  <th className="px-6 py-3">Experience</th>
                  <th className="px-6 py-3">Bookings</th>
                  <th className="px-6 py-3">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {topExperiences.length > 0 ? topExperiences.map((exp) => (
                  <tr key={exp.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{exp.title}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{exp.bookings}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-green-600">{CURRENCY_SYMBOL}{exp.revenue.toLocaleString()}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={3} className="px-6 py-10 text-center text-gray-400">No experiences found</td>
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
