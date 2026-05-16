'use client';

import { useEffect, useState } from 'react';
import { BarChart3, Banknote, CalendarCheck, CreditCard, Loader2, MapPin, Users } from 'lucide-react';
import { getAuthUser } from '@/lib/adminAuth';
import { CURRENCY_SYMBOL } from '@/lib/constants';
import { withHostOrAdminAuth } from '@/components/withAuth';

type AnalyticsRow = {
  bookingId: string;
  bookingDate: string;
  listingTitle: string;
  customerName: string;
  hostName: string;
  locationName: string;
  bookingStatus: string;
  paymentStatus: string;
  commissionStatus: string;
  grossBookingValue: number;
  hostPayoutAmount: number;
  platformGrossCommission: number;
  commissionableNetRevenue: number;
  locationHeadCommissionRate: number;
  locationHeadCommissionAmount: number;
  mimiRetainedAmount: number;
};

const rangeOptions = [
  { value: 'week', label: 'Last 7 days' },
  { value: 'month', label: 'Current month' },
  { value: 'quarter', label: 'Current quarter' },
  { value: 'six_months', label: 'Last 6 months' },
  { value: 'year', label: 'Current year' },
];

function currency(value: unknown) {
  const amount = Number(value || 0);
  return `${CURRENCY_SYMBOL}${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function numberValue(value: unknown) {
  return Number(value || 0).toLocaleString('en-IN');
}

function titleForRole(role?: string) {
  if (role === 'HOST') return 'Host Analytics';
  if (role === 'SUBLOCATION_PARTNER') return 'Location Head Analytics';
  if (role === 'COUNTRY_HEAD') return 'Country Analytics';
  return 'Admin Analytics';
}

function subtitleForRole(role?: string) {
  if (role === 'HOST') return 'Your own bookings, gross value, MiMi commission, and host payout.';
  if (role === 'SUBLOCATION_PARTNER') return 'Your assigned location bookings, host payout, net revenue, and Location Head commission.';
  if (role === 'COUNTRY_HEAD') return 'Country-level operational view. Country Head commission is excluded from the current finance logic.';
  return 'Platform-wide booking finance, host payouts, Location Head commission, and retained MiMi amount.';
}

function MetricCard({
  label,
  value,
  helper,
  icon: Icon,
}: {
  label: string;
  value: string;
  helper?: string;
  icon: any;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold text-slate-950">{value}</p>
          {helper && <p className="mt-1 text-xs text-slate-500">{helper}</p>}
        </div>
        <div className="rounded-xl bg-[#327D81]/10 p-3 text-[#327D81]">
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState('month');
  const [analytics, setAnalytics] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<{ id: string; role: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const user = getAuthUser();
    if (user) {
      setCurrentUser({ id: user.id, role: user.role });
    }
  }, []);

  useEffect(() => {
    const fetchAnalytics = async () => {
      if (!currentUser) return;

      try {
        setLoading(true);
        setError(null);
        const params = new URLSearchParams({ timeRange });
        const response = await fetch(`/api/admin/analytics?${params.toString()}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data?.error || 'Failed to load analytics');
        }

        setAnalytics(data);
      } catch (err: any) {
        setError(err?.message || 'Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [currentUser, timeRange]);

  const role = currentUser?.role;
  const overview = analytics?.overview || {};
  const rows: AnalyticsRow[] = analytics?.bookingFinance || [];
  const emptyColSpan = role === 'HOST' ? 6 : role === 'SUBLOCATION_PARTNER' ? 7 : 9;

  const metrics = role === 'HOST'
    ? [
        { label: 'Total Bookings', value: numberValue(overview.totalBookings), helper: 'Filtered period', icon: CalendarCheck },
        { label: 'Gross Booking Value', value: currency(overview.grossBookingValue), helper: 'Customer paid amount', icon: CreditCard },
        { label: 'Host Payout Earned', value: currency(overview.myEarnings), helper: 'After MiMi platform commission', icon: Banknote },
        { label: 'Pending Payout', value: currency(overview.pendingPayout), helper: 'Not yet marked paid', icon: BarChart3 },
      ]
    : role === 'SUBLOCATION_PARTNER'
      ? [
          { label: 'Completed Bookings', value: numberValue(overview.completedBookings), helper: 'Completed in period', icon: CalendarCheck },
          { label: 'Gross Booking Value', value: currency(overview.grossBookingValue), helper: 'Assigned location only', icon: CreditCard },
          { label: 'Commissionable Net Revenue', value: currency(overview.commissionableNetRevenue), helper: 'Base for Location Head commission', icon: BarChart3 },
          { label: 'My Commission', value: currency(overview.myEarnings), helper: 'From MiMi net revenue', icon: Banknote },
        ]
      : [
          { label: 'Gross Booking Value', value: currency(overview.grossBookingValue), helper: 'Customer paid amount', icon: CreditCard },
          { label: 'Host Payouts', value: currency(overview.hostPayouts), helper: 'Amount payable to hosts', icon: Users },
          { label: 'Location Head Commission', value: currency(overview.locationHeadCommissionPayable), helper: 'From net revenue only', icon: MapPin },
          { label: 'MiMi Retained Amount', value: currency(overview.mimiRetainedAmount), helper: 'After LH commission', icon: Banknote },
        ];

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-[#327D81] p-6 text-white shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-100">Mindset Mingle Finance</p>
            <h1 className="mt-2 text-3xl font-bold">{titleForRole(role)}</h1>
            <p className="mt-2 max-w-3xl text-sm text-slate-200">{subtitleForRole(role)}</p>
            {analytics?.scope?.period && (
              <p className="mt-3 text-xs font-medium text-teal-100">Showing: {analytics.scope.period}</p>
            )}
          </div>

          <select
            value={timeRange}
            onChange={(event) => setTimeRange(event.target.value)}
            className="w-full rounded-xl border border-white/20 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm md:w-56"
          >
            {rangeOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading analytics...
        </div>
      )}

      {error && !loading && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && analytics && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => (
              <MetricCard key={metric.label} {...metric} />
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-5">
              <h2 className="text-lg font-bold text-slate-950">Booking Finance</h2>
              <p className="mt-1 text-sm text-slate-500">
                Backend-calculated finance breakdown. Location Head commission is based on commissionable net revenue, not the full booking value.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Booking</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Listing</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Host / Location</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">Customer Paid</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">Host Payout</th>
                    {role !== 'HOST' && (
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">Net Revenue</th>
                    )}
                    {role === 'SUBLOCATION_PARTNER' && (
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">My Commission</th>
                    )}
                    {role !== 'HOST' && role !== 'SUBLOCATION_PARTNER' && (
                      <>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">LH Commission</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">MiMi Retained</th>
                      </>
                    )}
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={emptyColSpan} className="px-4 py-12 text-center text-sm text-slate-500">
                        No booking finance records for this period.
                      </td>
                    </tr>
                  ) : rows.map((row) => (
                    <tr key={row.bookingId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-4 align-top">
                        <div className="text-sm font-semibold text-slate-950">{row.bookingId.slice(0, 8)}</div>
                        <div className="text-xs text-slate-500">{row.bookingDate}</div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="max-w-xs text-sm font-medium text-slate-900">{row.listingTitle}</div>
                        <div className="text-xs text-slate-500">{row.customerName}</div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="text-sm font-medium text-slate-900">{row.hostName}</div>
                        <div className="text-xs text-slate-500">{row.locationName || 'No location'}</div>
                      </td>
                      <td className="px-4 py-4 text-right align-top text-sm font-semibold text-slate-900">{currency(row.grossBookingValue)}</td>
                      <td className="px-4 py-4 text-right align-top text-sm font-semibold text-emerald-700">{currency(row.hostPayoutAmount)}</td>
                      {role !== 'HOST' && (
                        <td className="px-4 py-4 text-right align-top text-sm font-semibold text-slate-900">{currency(row.commissionableNetRevenue)}</td>
                      )}
                      {role === 'SUBLOCATION_PARTNER' && (
                        <td className="px-4 py-4 text-right align-top text-sm font-semibold text-[#327D81]">{currency(row.locationHeadCommissionAmount)}</td>
                      )}
                      {role !== 'HOST' && role !== 'SUBLOCATION_PARTNER' && (
                        <>
                          <td className="px-4 py-4 text-right align-top text-sm font-semibold text-[#327D81]">{currency(row.locationHeadCommissionAmount)}</td>
                          <td className="px-4 py-4 text-right align-top text-sm font-semibold text-slate-950">{currency(row.mimiRetainedAmount)}</td>
                        </>
                      )}
                      <td className="px-4 py-4 align-top">
                        <div className="text-xs font-semibold uppercase text-slate-700">{row.bookingStatus}</div>
                        <div className="mt-1 text-xs text-slate-500">{row.paymentStatus}</div>
                        <div className="mt-1 inline-flex rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
                          {row.commissionStatus.replaceAll('_', ' ')}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default withHostOrAdminAuth(AnalyticsPage);
