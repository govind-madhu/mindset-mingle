'use client';

import { useState, useEffect } from 'react';
import withAuth, { withAdminAuth } from '@/components/withAuth';
import { getAuthUser } from '@/lib/adminAuth';
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { 
  Users, 
  Calendar, 
  CreditCard, 
  TrendingUp, 
  MapPin, 
  Star 
} from 'lucide-react';

function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState('month');
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<{ id: string; role: string } | null>(null);

  useEffect(() => {
    // Get current user info from unified auth (supports both NextAuth and custom login)
    const user = getAuthUser();
    if (user) {
      setCurrentUser({ id: user.id, role: user.role });
    }
  }, []);

  useEffect(() => {
    const fetchAnalytics = async () => {
      if (!currentUser) return;

      // Build query parameters for country/location-specific filtering
      const params = new URLSearchParams();
      if (currentUser.role === 'COUNTRY_HEAD' || currentUser.role === 'SUBLOCATION_PARTNER') {
        params.append('userId', currentUser.id);
        params.append('userRole', currentUser.role);
      }

      const res = await fetch(`/api/admin/analytics?${params.toString()}`);
      const data = await res.json();
      setAnalytics(data);
      setLoading(false);
    };

    if (currentUser) {
      fetchAnalytics();
    }
  }, [currentUser]);

  if (loading || !analytics) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            {currentUser?.role === 'COUNTRY_HEAD' ? 'Country Analytics' : 
             currentUser?.role === 'SUBLOCATION_PARTNER' ? 'Location Analytics' : 'Analytics'}
          </h1>
          {currentUser?.role === 'COUNTRY_HEAD' && (
            <p className="text-sm text-gray-500 mt-1">
              Viewing analytics for your assigned country
            </p>
          )}
          {currentUser?.role === 'SUBLOCATION_PARTNER' && (
            <p className="text-sm text-gray-500 mt-1">
              Viewing analytics for your assigned location
            </p>
          )}
        </div>
        <select
          value={timeRange}
          onChange={(e) => setTimeRange(e.target.value)}
          className="w-full sm:w-auto rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
        >
          <option value="week">Last 7 days</option>
          <option value="month">Last 30 days</option>
          <option value="year">Last 12 months</option>
        </select>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Users
                  </dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-gray-900">
                      {analytics.overview.totalUsers}
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Calendar className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Bookings
                  </dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-gray-900">
                      {analytics.overview.totalBookings}
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CreditCard className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Revenue
                  </dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-gray-900">
                       {CURRENCY_SYMBOL}{analytics.overview.totalRevenue}
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <MapPin className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Experiences
                  </dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-gray-900">
                      {analytics.overview.totalExperiences}
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <MapPin className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Locations
                  </dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-gray-900">
                      {analytics.overview.totalLocations}
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Star className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Average Rating
                  </dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-gray-900">
                      {analytics.overview.averageRating}
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-4 py-5 sm:px-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">
            Recent Bookings
          </h3>
        </div>
        <div className="border-t border-gray-200">
          {/* Mobile list */}
          <div className="lg:hidden">
            <ul className="divide-y divide-gray-200">
              {analytics.recentBookings.map((booking: any) => (
                <li key={booking.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-gray-900 truncate">
                        {booking.experience}
                      </div>
                      <div className="mt-1 text-xs text-gray-500">
                        {booking.user} • {booking.date}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {(currentUser?.role !== 'COUNTRY_HEAD' && currentUser?.role !== 'SUBLOCATION_PARTNER') && !!booking.country && (
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                            {booking.country}
                          </span>
                        )}
                        {currentUser?.role !== 'SUBLOCATION_PARTNER' && !!booking.location && (
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                            {booking.location}
                          </span>
                        )}
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                          {CURRENCY_SYMBOL}{booking.amount}
                        </span>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Desktop table */}
          <div className="hidden lg:block overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Experience
                </th>
                {currentUser?.role !== 'COUNTRY_HEAD' && currentUser?.role !== 'SUBLOCATION_PARTNER' && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Country
                  </th>
                )}
                {currentUser?.role !== 'SUBLOCATION_PARTNER' && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Location
                  </th>
                )}
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {analytics.recentBookings.map((booking: any) => (
                <tr key={booking.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {booking.experience}
                  </td>
                  {currentUser?.role !== 'COUNTRY_HEAD' && currentUser?.role !== 'SUBLOCATION_PARTNER' && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {booking.country}
                    </td>
                  )}
                  {currentUser?.role !== 'SUBLOCATION_PARTNER' && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {booking.location}
                    </td>
                  )}
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {booking.user}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {booking.date}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {CURRENCY_SYMBOL}{booking.amount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      </div>

      {/* Top Experiences */}
      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-4 py-5 sm:px-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">
            Top Experiences
          </h3>
        </div>
        <div className="border-t border-gray-200">
          {/* Mobile list */}
          <div className="lg:hidden">
            <ul className="divide-y divide-gray-200">
              {analytics.topExperiences.map((experience: any) => (
                <li key={experience.id} className="p-4">
                  <div className="text-sm font-semibold text-gray-900 truncate">
                    {experience.title}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(currentUser?.role !== 'COUNTRY_HEAD' && currentUser?.role !== 'SUBLOCATION_PARTNER') && !!experience.country && (
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                        {experience.country}
                      </span>
                    )}
                    {currentUser?.role !== 'SUBLOCATION_PARTNER' && !!experience.location && (
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                        {experience.location}
                      </span>
                    )}
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-indigo-100 text-indigo-800">
                      {experience.bookings} bookings
                    </span>
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                      {CURRENCY_SYMBOL}{experience.revenue}
                    </span>
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                      ★ {experience.rating}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Desktop table */}
          <div className="hidden lg:block overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Experience
                </th>
                {currentUser?.role !== 'COUNTRY_HEAD' && currentUser?.role !== 'SUBLOCATION_PARTNER' && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Country
                  </th>
                )}
                {currentUser?.role !== 'SUBLOCATION_PARTNER' && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Location
                  </th>
                )}
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Bookings
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Revenue
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Rating
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {analytics.topExperiences.map((experience: any) => (
                <tr key={experience.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {experience.title}
                  </td>
                  {currentUser?.role !== 'COUNTRY_HEAD' && currentUser?.role !== 'SUBLOCATION_PARTNER' && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {experience.country}
                    </td>
                  )}
                  {currentUser?.role !== 'SUBLOCATION_PARTNER' && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {experience.location}
                    </td>
                  )}
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {experience.bookings}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {CURRENCY_SYMBOL}{experience.revenue}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {experience.rating}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default withAdminAuth(AnalyticsPage);