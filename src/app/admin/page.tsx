'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import withAuth, { withAdminAuth, withHostOrAdminAuth } from '@/components/withAuth';
import { CURRENCY_SYMBOL } from "@/lib/constants";
import {
  Users,
  Globe,
  MapPin,
  Calendar,
  CreditCard,
  BarChart3,
  Package,
} from 'lucide-react';

function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalExperiences: 0,
    totalBookings: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    // Fetch analytics overview from API
    const fetchStats = async () => {
      setLoading(true);
      try {
        // Get user context from localStorage
        let userId = '';
        let userRole = '';
        
        if (typeof window !== 'undefined') {
          const authData = localStorage.getItem('auth');
          if (authData) {
            try {
              const userData = JSON.parse(authData);
              userId = userData.user?.id || '';
              userRole = userData.role || '';
              setRole(userRole);
            } catch (e) {
              console.error('Error parsing auth data:', e);
              setRole(null);
            }
          }
        }

        // Build query parameters
        const params = new URLSearchParams();
        if (userId) params.append('userId', userId);
        if (userRole) params.append('userRole', userRole);

        const res = await fetch(`/api/admin/analytics?${params.toString()}`);
        
        if (!res.ok) {
          throw new Error(`Analytics API returned ${res.status}`);
        }
        
        const data = await res.json();
        
        if (data.error) {
          console.error('Analytics API error:', data.error);
          throw new Error(data.error);
        }
        
        setStats({
          totalUsers: data.overview?.totalUsers || 0,
          totalExperiences: data.overview?.totalExperiences || 0,
          totalBookings: (data.overview?.experienceBookings || 0) + (data.overview?.eventBookings || 0),
          totalRevenue: data.overview?.totalRevenue || 0,
        });
      } catch (error) {
        console.error('Failed to fetch analytics:', error);
        // Set default values on error
        setStats({
          totalUsers: 0,
          totalExperiences: 0,
          totalBookings: 0,
          totalRevenue: 0,
        });
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [router]);

  const allDashboardItems = [
    {
      title: 'Users',
      value: stats.totalUsers,
      icon: Users,
      color: 'bg-blue-500',
      href: '/admin/users',
      roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER'],
    },
    {
      title: 'Experiences',
      value: stats.totalExperiences,
      icon: Package,
      color: 'bg-green-500',
      href: '/admin/experiences',
      roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'],
    },
    {
      title: 'Events',
      value: 'Manage',
      icon: Calendar,
      color: 'bg-teal-500',
      href: '/admin/events',
      roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'],
    },
    {
      title: 'Countries',
      value: 12,
      icon: Globe,
      color: 'bg-purple-500',
      href: '/admin/countries',
      roles: ['ADMIN', 'COUNTRY_HEAD'],
    },
    {
      title: 'Sub-locations',
      value: 24,
      icon: MapPin,
      color: 'bg-yellow-500',
      href: '/admin/sublocations',
      roles: ['ADMIN', 'COUNTRY_HEAD'],
    },
    {
      title: 'Bookings',
      value: stats.totalBookings,
      icon: Calendar,
      color: 'bg-red-500',
      href: '/admin/bookings',
      roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER'],
    },
    {
      title: 'Commissions',
      value: `${CURRENCY_SYMBOL}2,500`,
      icon: CreditCard,
      color: 'bg-indigo-500',
      href: '/admin/commissions',
      roles: ['ADMIN', 'COUNTRY_HEAD'],
    },
    {
      title: 'Analytics',
      value: 'View',
      icon: BarChart3,
      color: 'bg-pink-500',
      href: '/admin/analytics',
      roles: ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER'],
    },
  ];

  const dashboardItems = role
    ? allDashboardItems.filter((i) => i.roles.includes(role))
    : allDashboardItems;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>
      {loading ? (
        <div className="text-center text-gray-500 py-10">Loading dashboard...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {dashboardItems.map((item) => (
            <div
              key={item.title}
              className="bg-white rounded-lg shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow"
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
      )}

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold mb-4">Recent Activity</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="bg-blue-100 p-2 rounded-full">
                  <Users className="w-4 h-4 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm font-medium">New user registered</p>
                  <p className="text-xs text-gray-500">2 minutes ago</p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="bg-green-100 p-2 rounded-full">
                  <Package className="w-4 h-4 text-green-500" />
                </div>
                <div>
                  <p className="text-sm font-medium">New experience added</p>
                  <p className="text-xs text-gray-500">1 hour ago</p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="bg-yellow-100 p-2 rounded-full">
                  <Calendar className="w-4 h-4 text-yellow-500" />
                </div>
                <div>
                  <p className="text-sm font-medium">New booking received</p>
                  <p className="text-xs text-gray-500">3 hours ago</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-4">
            {/* For HOST, show only Experiences and Events actions; others for admin roles */}
            <button
              onClick={() => router.push('/admin/experiences')}
              className="flex items-center justify-center space-x-2 bg-indigo-500 text-white px-4 py-2 rounded-md hover:bg-indigo-600 transition-colors"
            >
              <Package className="w-4 h-4" />
              <span>Add Experience</span>
            </button>
            <button
              onClick={() => router.push('/admin/events')}
              className="flex items-center justify-center space-x-2 bg-teal-500 text-white px-4 py-2 rounded-md hover:bg-teal-600 transition-colors"
            >
              <Calendar className="w-4 h-4" />
              <span>Add Event</span>
            </button>
            {role !== 'HOST' && (
              <>
                <button
                  onClick={() => router.push('/admin/users/new')}
                  className="flex items-center justify-center space-x-2 bg-green-500 text-white px-4 py-2 rounded-md hover:bg-green-600 transition-colors"
                >
                  <Users className="w-4 h-4" />
                  <span>Add User</span>
                </button>
                <button
                  onClick={() => router.push('/admin/countries/new')}
                  className="flex items-center justify-center space-x-2 bg-purple-500 text-white px-4 py-2 rounded-md hover:bg-purple-600 transition-colors"
                >
                  <Globe className="w-4 h-4" />
                  <span>Add Country</span>
                </button>
                <button
                  onClick={() => router.push('/admin/sublocations/new')}
                  className="flex items-center justify-center space-x-2 bg-yellow-500 text-white px-4 py-2 rounded-md hover:bg-yellow-600 transition-colors"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Add Location</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default withHostOrAdminAuth(AdminDashboard);