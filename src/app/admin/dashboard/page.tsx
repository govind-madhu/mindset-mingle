'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Activity,
  ArrowRight,
  Banknote,
  CalendarDays,
  CreditCard,
  Loader2,
  MapPin,
  Package,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import { withHostOrAdminAuth } from '@/components/withAuth';
import { CURRENCY_SYMBOL } from '@/lib/constants';

type DashboardRole = 'ADMIN' | 'SUPER_ADMIN' | 'COUNTRY_HEAD' | 'SUBLOCATION_PARTNER' | 'HOST' | string;
type TimeRange = 'week' | 'month' | 'quarter' | 'six_months' | 'year';

type AnalyticsData = {
  scope?: {
    role?: DashboardRole;
    period?: string;
  };
  overview?: Record<string, number>;
  recentBookings?: Array<{
    id: string;
    experience: string;
    user: string;
    date: string;
    amount: number;
    type?: string;
    country?: string;
    location?: string;
    earnings?: number;
  }>;
  topExperiences?: Array<ListingSummary>;
  topEvents?: Array<ListingSummary>;
};

type ListingSummary = {
  id: string;
  title: string;
  type?: string;
  country?: string;
  location?: string;
  bookings: number;
  revenue: number;
  earnings: number;
};

function getStoredRole() {
  if (typeof window === 'undefined') return null;

  const readCookie = (name: string) => {
    const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : null;
  };

  const userCookie = readCookie('user');
  if (userCookie) {
    try {
      const parsed = JSON.parse(userCookie);
      if (parsed?.role) return String(parsed.role);
    } catch {
      // Continue to localStorage fallback.
    }
  }

  const authData = localStorage.getItem('auth');
  if (authData) {
    try {
      const parsed = JSON.parse(authData);
      return parsed?.role || parsed?.user?.role || null;
    } catch {
      return null;
    }
  }

  return null;
}

function currency(value: unknown) {
  return `${CURRENCY_SYMBOL}${Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
}

function compactNumber(value: unknown) {
  return Number(value || 0).toLocaleString('en-IN');
}

function roleLabel(role?: DashboardRole | null) {
  if (role === 'HOST') return 'Host Dashboard';
  if (role === 'SUBLOCATION_PARTNER') return 'Location Dashboard';
  if (role === 'COUNTRY_HEAD') return 'Country Dashboard';
  return 'Admin Dashboard';
}

function roleIntro(role?: DashboardRole | null) {
  if (role === 'HOST') return 'Track bookings, upcoming work, earnings, and the listings guests are choosing.';
  if (role === 'SUBLOCATION_PARTNER') return 'See location-level bookings, host payouts, and commission performance in one place.';
  if (role === 'COUNTRY_HEAD') return 'Monitor country activity, listings, bookings, and location performance.';
  return 'A clean operating view of bookings, revenue, hosts, locations, and platform movement.';
}

const periodOptions: Array<{ value: TimeRange; label: string }> = [
  { value: 'week', label: 'Last 7 days' },
  { value: 'month', label: 'Current month' },
  { value: 'quarter', label: 'Current quarter' },
  { value: 'six_months', label: 'Last 6 months' },
  { value: 'year', label: 'Current year' },
];

function getMetricCards(role: DashboardRole | null, overview: Record<string, number>) {
  if (role === 'HOST') {
    return [
      { label: 'Bookings', value: compactNumber(overview.totalBookings), helper: 'In selected period', icon: CalendarDays, tone: 'teal' },
      { label: 'Gross Value', value: currency(overview.grossBookingValue), helper: 'Customer booking value', icon: CreditCard, tone: 'slate' },
      { label: 'Host Earnings', value: currency(overview.myEarnings), helper: 'After MiMi commission', icon: Banknote, tone: 'emerald' },
      { label: 'Pending Payout', value: currency(overview.pendingPayout), helper: 'Not marked paid yet', icon: TrendingUp, tone: 'amber' },
    ];
  }

  if (role === 'SUBLOCATION_PARTNER') {
    return [
      { label: 'Completed Bookings', value: compactNumber(overview.completedBookings), helper: 'Completed locally', icon: CalendarDays, tone: 'teal' },
      { label: 'Gross Value', value: currency(overview.grossBookingValue), helper: 'Assigned location', icon: CreditCard, tone: 'slate' },
      { label: 'Net Revenue', value: currency(overview.commissionableNetRevenue), helper: 'Base for commission', icon: Activity, tone: 'indigo' },
      { label: 'My Commission', value: currency(overview.myEarnings), helper: 'Location head share', icon: Banknote, tone: 'emerald' },
    ];
  }

  if (role === 'COUNTRY_HEAD') {
    return [
      { label: 'Bookings', value: compactNumber(overview.totalBookings), helper: 'Country scope', icon: CalendarDays, tone: 'teal' },
      { label: 'Gross Value', value: currency(overview.grossBookingValue), helper: 'Customer paid value', icon: CreditCard, tone: 'slate' },
      { label: 'Active Listings', value: compactNumber(overview.activeListings), helper: 'Experiences + events', icon: Package, tone: 'indigo' },
      { label: 'Locations', value: compactNumber(overview.totalLocations), helper: 'Managed locations', icon: MapPin, tone: 'amber' },
    ];
  }

  return [
    { label: 'Gross Booking Value', value: currency(overview.grossBookingValue), helper: 'Customer paid value', icon: CreditCard, tone: 'slate' },
    { label: 'Total Bookings', value: compactNumber(overview.totalBookings), helper: 'Experiences + events', icon: CalendarDays, tone: 'teal' },
    { label: 'Host Payouts', value: currency(overview.hostPayouts), helper: 'Payable to hosts', icon: Users, tone: 'emerald' },
    { label: 'MiMi Retained', value: currency(overview.mimiRetainedAmount), helper: 'After LH commission', icon: Banknote, tone: 'indigo' },
  ];
}

function getQuickActions(role: DashboardRole | null) {
  const shared = [
    { label: 'Manage Experiences', href: '/admin/experiences', icon: Star, helper: 'Create, edit, approve, and review media.' },
    { label: 'Manage Events', href: '/admin/events', icon: CalendarDays, helper: 'Create one-time or recurring events.' },
    { label: 'Analytics', href: '/admin/analytics', icon: TrendingUp, helper: 'Open the detailed finance view.' },
  ];

  if (role === 'HOST') {
    return [
      { label: 'My Experiences', href: '/admin/experiences', icon: Star, helper: 'Keep your experience listings ready.' },
      { label: 'My Events', href: '/admin/events', icon: CalendarDays, helper: 'Manage event dates and guest capacity.' },
      { label: 'My Bookings', href: '/admin/bookings', icon: Users, helper: 'See guests, dates, and payment state.' },
      { label: 'Host Analytics', href: '/admin/analytics', icon: TrendingUp, helper: 'Track earnings and booking value.' },
    ];
  }

  if (role === 'SUBLOCATION_PARTNER') {
    return [
      ...shared,
      { label: 'Bookings', href: '/admin/bookings', icon: Users, helper: 'Review local bookings and guest flow.' },
    ];
  }

  if (role === 'COUNTRY_HEAD') {
    return [
      ...shared,
      { label: 'Locations', href: '/admin/sublocations', icon: MapPin, helper: 'Manage country locations and heads.' },
      { label: 'Bookings', href: '/admin/bookings', icon: Users, helper: 'Review country-level bookings.' },
    ];
  }

  return [
    ...shared,
    { label: 'Users & Hosts', href: '/admin/users', icon: Users, helper: 'Manage roles, host approvals, and access.' },
    { label: 'Bookings', href: '/admin/bookings', icon: Users, helper: 'Review payments, cancellations, and guests.' },
  ];
}

function toneClasses(tone: string) {
  const tones: Record<string, string> = {
    teal: 'bg-[#327d81]/10 text-[#327d81] ring-[#327d81]/20',
    slate: 'bg-slate-900/10 text-slate-900 ring-slate-200',
    emerald: 'bg-emerald-500/10 text-emerald-700 ring-emerald-200',
    amber: 'bg-amber-400/15 text-amber-700 ring-amber-200',
    indigo: 'bg-indigo-500/10 text-indigo-700 ring-indigo-200',
  };

  return tones[tone] || tones.teal;
}

function MetricCard({ metric, loading }: { metric: ReturnType<typeof getMetricCards>[number]; loading: boolean }) {
  const Icon = metric.icon;

  return (
    <div className="rounded-3xl border border-white/70 bg-white p-5 shadow-sm shadow-slate-200/60">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-500">{metric.label}</p>
          <p className="mt-2 truncate text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
            {loading ? '...' : metric.value}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500">{metric.helper}</p>
        </div>
        <div className={`rounded-2xl p-3 ring-1 ${toneClasses(metric.tone)}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm font-medium text-slate-500">
      {message}
    </div>
  );
}

function RecentBookingCard({ booking }: { booking: NonNullable<AnalyticsData['recentBookings']>[number] }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-950">{booking.experience}</p>
          <p className="mt-1 text-xs text-slate-500">{booking.user}</p>
        </div>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#327d81] ring-1 ring-slate-200">
          {currency(booking.amount)}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
        <span>{booking.date}</span>
        {booking.location && <span>{booking.location}</span>}
        {booking.type && <span className="rounded-full bg-white px-2 py-1 text-slate-600">{booking.type}</span>}
      </div>
    </div>
  );
}

function ListingRow({ listing }: { listing: ListingSummary }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-950">{listing.title}</p>
          <p className="mt-1 text-xs text-slate-500">
            {[listing.location, listing.country].filter(Boolean).join(', ') || 'No location'}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-[#327d81]/10 px-3 py-1 text-xs font-bold text-[#327d81]">
          {compactNumber(listing.bookings)} bookings
        </span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="font-semibold text-slate-500">Revenue</p>
          <p className="mt-1 font-black text-slate-950">{currency(listing.revenue)}</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="font-semibold text-slate-500">Earnings</p>
          <p className="mt-1 font-black text-emerald-700">{currency(listing.earnings)}</p>
        </div>
      </div>
    </div>
  );
}

function DashboardPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [currentRole, setCurrentRole] = useState<DashboardRole | null>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>('month');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchDashboard = async (range: TimeRange = timeRange) => {
    try {
      setRefreshing(true);
      setError('');
      const response = await fetch(`/api/admin/analytics?timeRange=${encodeURIComponent(range)}`, { cache: 'no-store' });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || 'Failed to load dashboard');
      }

      setAnalytics(data);
      if (data?.scope?.role) {
        setCurrentRole(data.scope.role);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (status === 'loading') return;

    const role = session?.user?.role || getStoredRole();
    if (!role) {
      router.push('/auth/login');
      return;
    }

    setCurrentRole(role);
    fetchDashboard(timeRange);
  }, [router, session, status, timeRange]);

  const overview = analytics?.overview || {};
  const metrics = useMemo(() => getMetricCards(currentRole, overview), [currentRole, overview]);
  const quickActions = useMemo(() => getQuickActions(currentRole), [currentRole]);
  const topListings = [...(analytics?.topExperiences || []), ...(analytics?.topEvents || [])].slice(0, 5);
  const selectedPeriod = analytics?.scope?.period || periodOptions.find((option) => option.value === timeRange)?.label || 'Selected period';

  return (
    <div className="space-y-6 pb-6">
      <section className="overflow-hidden rounded-[1.5rem] border border-white/80 bg-white/95 p-4 shadow-sm shadow-slate-200/60 sm:p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#EDFBFB] px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-[#327d81] ring-1 ring-[#327d81]/15">
              <Sparkles className="h-3.5 w-3.5" />
              {selectedPeriod}
            </div>
            <h1 className="mt-3 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
              {roleLabel(currentRole)}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              {roleIntro(currentRole)}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="sr-only" htmlFor="dashboard-period">
              Dashboard period
            </label>
            <select
              id="dashboard-period"
              value={timeRange}
              onChange={(event) => setTimeRange(event.target.value as TimeRange)}
              className="h-11 rounded-full border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 shadow-sm outline-none transition hover:border-[#327d81]/50 focus:border-[#327d81] focus:ring-4 focus:ring-[#327d81]/10"
            >
              {periodOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => fetchDashboard(timeRange)}
              disabled={refreshing}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-slate-950 px-5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#327d81] disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing' : 'Refresh'}
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <MetricCard key={metric.label} metric={metric} loading={loading} />
        ))}
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.1fr,0.9fr]">
        <div className="rounded-[1.75rem] border border-white/70 bg-white p-5 shadow-sm shadow-slate-200/60 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#327d81]">Actions</p>
              <h2 className="mt-1 text-xl font-black text-slate-950">What needs attention</h2>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.label}
                  type="button"
                  onClick={() => router.push(action.href)}
                  className="group rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:-translate-y-0.5 hover:border-[#327d81]/40 hover:bg-[#EDFBFB]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="rounded-xl bg-white p-2.5 text-[#327d81] ring-1 ring-slate-200">
                      <Icon className="h-5 w-5" />
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-[#327d81]" />
                  </div>
                  <p className="mt-4 text-sm font-black text-slate-950">{action.label}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{action.helper}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-white/70 bg-white p-5 shadow-sm shadow-slate-200/60 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#327d81]">Recent</p>
              <h2 className="mt-1 text-xl font-black text-slate-950">Latest bookings</h2>
            </div>
            <button
              type="button"
              onClick={() => router.push('/admin/bookings')}
              className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-[#327d81] hover:text-[#327d81]"
            >
              View all
            </button>
          </div>

          <div className="mt-5 space-y-3">
            {loading ? (
              <div className="flex items-center justify-center rounded-2xl bg-slate-50 p-8 text-sm font-medium text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading bookings
              </div>
            ) : analytics?.recentBookings?.length ? (
              analytics.recentBookings.slice(0, 4).map((booking) => (
                <RecentBookingCard key={booking.id} booking={booking} />
              ))
            ) : (
              <EmptyState message="No recent bookings for this period." />
            )}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-[0.9fr,1.1fr]">
        <div className="rounded-[1.75rem] border border-white/70 bg-white p-5 shadow-sm shadow-slate-200/60 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-950">Operating focus</h2>
              <p className="text-sm text-slate-500">Clean next steps for this role.</p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {[
              currentRole === 'HOST' ? 'Keep upcoming booking details and guest information up to date.' : 'Review pending host and experience approvals frequently.',
              currentRole === 'HOST' ? 'Check payouts and booking status after every completed experience.' : 'Use analytics before changing commission or payout status.',
              'Use the health and notification tools once added before relying on production email delivery.',
            ].map((item) => (
              <div key={item} className="rounded-2xl bg-slate-50 p-4 text-sm font-medium leading-6 text-slate-600">
                {item}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-white/70 bg-white p-5 shadow-sm shadow-slate-200/60 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#327d81]">Performance</p>
              <h2 className="mt-1 text-xl font-black text-slate-950">Top listings</h2>
            </div>
            <button
              type="button"
              onClick={() => router.push('/admin/analytics')}
              className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-[#327d81] hover:text-[#327d81]"
            >
              Analytics
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-2">
            {loading ? (
              <div className="col-span-full flex items-center justify-center rounded-2xl bg-slate-50 p-8 text-sm font-medium text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading listings
              </div>
            ) : topListings.length ? (
              topListings.map((listing) => <ListingRow key={listing.id} listing={listing} />)
            ) : (
              <div className="lg:col-span-2">
                <EmptyState message="No listing performance data yet." />
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default withHostOrAdminAuth(DashboardPage);
