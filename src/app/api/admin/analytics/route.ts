import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuth } from '@/lib/apiAuth';
import {
  calculateBookingFinance,
  extractPaymentGatewayFee,
  isPaidPaymentStatus,
  isRefundedPayment,
} from '@/lib/bookingFinance';

export const dynamic = 'force-dynamic';

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN'];
const LOCATION_HEAD_LEVELS = ['LOCATION_HEAD', 'SUBLOCATION_PARTNER', 'LOCATION_PARTNER'];

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function endOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(23, 59, 59, 999);
  return next;
}

function addMonths(date: Date, months: number) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

function getDateRange(request: Request) {
  const { searchParams } = new URL(request.url);
  const range = searchParams.get('timeRange') || searchParams.get('range') || 'month';
  const now = new Date();

  if (range === 'week') {
    const start = startOfDay(new Date(now));
    start.setDate(start.getDate() - 6);
    return { range, start, end: endOfDay(now), label: 'Last 7 days' };
  }

  if (range === 'quarter') {
    const quarterStartMonth = Math.floor(now.getMonth() / 3) * 3;
    const start = new Date(now.getFullYear(), quarterStartMonth, 1);
    const end = new Date(now.getFullYear(), quarterStartMonth + 3, 0);
    return { range, start: startOfDay(start), end: endOfDay(end), label: 'Current quarter' };
  }

  if (range === 'six_months') {
    const start = startOfDay(addMonths(now, -5));
    start.setDate(1);
    return { range, start, end: endOfDay(now), label: 'Last 6 months' };
  }

  if (range === 'year') {
    const start = new Date(now.getFullYear(), 0, 1);
    const end = new Date(now.getFullYear(), 11, 31);
    return { range, start: startOfDay(start), end: endOfDay(end), label: `${now.getFullYear()}` };
  }

  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { range: 'month', start: startOfDay(start), end: endOfDay(end), label: 'Current month' };
}

function fullName(user: any) {
  return `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.email || 'Unknown';
}

async function resolveScope(userId: string, userRole: string, fallbackLocationIds: string[] = [], fallbackCountryId?: string) {
  if (ADMIN_ROLES.includes(userRole)) {
    return { isAdmin: true, countryId: null as string | null, locationIds: [] as string[], hostId: null as string | null };
  }

  if (userRole === 'HOST') {
    return { isAdmin: false, countryId: null, locationIds: [], hostId: userId };
  }

  if (userRole === 'SUBLOCATION_PARTNER') {
    const locations = await prisma.location.findMany({
      where: {
        OR: [
          { locationHeadId: userId },
          ...(fallbackLocationIds.length ? [{ id: { in: fallbackLocationIds } }] : []),
        ],
      },
      select: { id: true },
    });

    return {
      isAdmin: false,
      countryId: null,
      locationIds: Array.from(new Set(locations.map((location) => location.id))),
      hostId: null,
    };
  }

  if (userRole === 'COUNTRY_HEAD') {
    const country = fallbackCountryId
      ? { id: fallbackCountryId }
      : await prisma.country.findFirst({
          where: { countryHeadId: userId },
          select: { id: true },
        });

    return {
      isAdmin: false,
      countryId: country?.id || null,
      locationIds: [],
      hostId: null,
    };
  }

  return { isAdmin: false, countryId: null, locationIds: [], hostId: null };
}

function buildExperienceWhere(scope: Awaited<ReturnType<typeof resolveScope>>) {
  if (scope.isAdmin) return {};
  if (scope.hostId) return { hostId: scope.hostId };
  if (scope.locationIds.length) return { locationId: { in: scope.locationIds } };
  if (scope.countryId) return { countryId: scope.countryId };
  return { id: '__no_access__' };
}

function buildEventWhere(scope: Awaited<ReturnType<typeof resolveScope>>) {
  if (scope.isAdmin) return {};
  if (scope.hostId) return { hostId: scope.hostId };
  if (scope.locationIds.length) return { locationId: { in: scope.locationIds } };
  if (scope.countryId) return { location: { countryId: scope.countryId } };
  return { id: -1 };
}

function roleEarning(row: any, userRole: string, userId: string) {
  if (userRole === 'HOST') {
    return row.hostId === userId ? row.hostPayoutAmount : 0;
  }

  if (userRole === 'SUBLOCATION_PARTNER') {
    return row.locationHeadId === userId ? row.locationHeadCommissionAmount : 0;
  }

  if (ADMIN_ROLES.includes(userRole)) {
    return row.mimiRetainedAmount;
  }

  return 0;
}

function rolePaidCommission(booking: any, userRole: string, userId: string) {
  const rows = Array.isArray(booking.commission) ? booking.commission : [];
  return rows
    .filter((commission: any) => {
      const isPaid = String(commission.status || '').toLowerCase() === 'paid';
      if (!isPaid) return false;
      if (userRole === 'HOST') return commission.userId === userId && commission.roleLevel === 'HOST';
      if (userRole === 'SUBLOCATION_PARTNER') {
        return commission.userId === userId && LOCATION_HEAD_LEVELS.includes(commission.roleLevel);
      }
      if (ADMIN_ROLES.includes(userRole)) return commission.roleLevel === 'ADMIN';
      return false;
    })
    .reduce((sum: number, commission: any) => sum + Number(commission.commissionAmount || 0), 0);
}

export async function GET(request: Request) {
  try {
    const authResult = await requireAuth(request, ['ADMIN', 'SUPER_ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST']);
    if (authResult.error) return authResult.error;

    const authUser = authResult.user!;
    const userId = authUser.userId;
    const userRole = authUser.role;
    const isAdmin = ADMIN_ROLES.includes(userRole);
    const dateRange = getDateRange(request);
    const scope = await resolveScope(userId, userRole, authUser.locationIds || [], authUser.locationCountryId);
    const experienceWhere = buildExperienceWhere(scope);
    const eventWhere = buildEventWhere(scope);

    const bookingWhere = {
      AND: [
        { date: { gte: dateRange.start, lte: dateRange.end } },
        ...(scope.isAdmin
          ? []
          : [{
              OR: [
                { experience: experienceWhere },
                { event: eventWhere },
              ],
            }]),
      ],
    };

    const [
      totalUsers,
      totalLocations,
      totalExperiences,
      totalEvents,
      scopedExperiences,
      scopedEvents,
      bookings,
    ] = await Promise.all([
      isAdmin || userRole === 'COUNTRY_HEAD' ? prisma.user.count() : Promise.resolve(0),
      prisma.location.count({ where: scope.countryId ? { countryId: scope.countryId } : scope.locationIds.length ? { id: { in: scope.locationIds } } : {} }),
      prisma.experience.count({ where: experienceWhere }),
      prisma.event.count({ where: eventWhere }),
      prisma.experience.findMany({
        where: experienceWhere,
        select: { id: true, hostId: true },
      }),
      prisma.event.findMany({
        where: eventWhere,
        select: { id: true, hostId: true },
      }),
      prisma.booking.findMany({
        where: bookingWhere,
        orderBy: { date: 'desc' },
        include: {
          user: { select: { firstName: true, lastName: true, email: true } },
          payment: {
            select: {
              amount: true,
              status: true,
              refunded: true,
              paymentType: true,
              remainingAmount: true,
              gatewayResponse: true,
            },
          },
          commission: {
            select: {
              userId: true,
              roleLevel: true,
              status: true,
              commissionAmount: true,
            },
          },
          experience: {
            select: {
              id: true,
              title: true,
              hostId: true,
              host: { select: { id: true, firstName: true, lastName: true, email: true, commissionPercentage: true } },
              country: { select: { name: true } },
              location: {
                select: {
                  id: true,
                  name: true,
                  locationHeadId: true,
                  locationHead: { select: { id: true, firstName: true, lastName: true, email: true, commissionPercentage: true } },
                },
              },
              reviews: { select: { rating: true } },
            },
          },
          event: {
            select: {
              id: true,
              title: true,
              hostId: true,
              host: { select: { id: true, firstName: true, lastName: true, email: true, commissionPercentage: true } },
              location: {
                select: {
                  id: true,
                  name: true,
                  country: { select: { name: true } },
                  locationHeadId: true,
                  locationHead: { select: { id: true, firstName: true, lastName: true, email: true, commissionPercentage: true } },
                },
              },
              reviews: { select: { rating: true } },
            },
          },
        },
      }),
    ]);

    const activeHostIds = new Set([
      ...scopedExperiences.map((experience) => experience.hostId),
      ...scopedEvents.map((event) => event.hostId),
    ].filter(Boolean));

    const bookingFinance = bookings.map((booking: any) => {
      const listing = booking.experience || booking.event;
      const listingType = booking.experience ? 'EXPERIENCE' : 'EVENT';
      const host = listing?.host || null;
      const location = booking.experience?.location || booking.event?.location || null;
      const countryName = booking.experience?.country?.name || booking.event?.location?.country?.name || '';
      const locationHead = location?.locationHead || null;
      const grossBookingValue = Number(booking.totalPrice ?? booking.payment?.amount ?? 0);
      const finance = calculateBookingFinance({
        grossBookingValue,
        hostPlatformCommissionPercent: host?.commissionPercentage,
        hasLocationHead: Boolean(locationHead?.id),
        locationHeadCommissionPercent: locationHead?.commissionPercentage,
        paymentGatewayFee: extractPaymentGatewayFee(booking.payment?.gatewayResponse),
      });
      const paymentStatus = booking.payment?.status || 'NO_PAYMENT';
      const revenueEligible =
        booking.status !== 'CANCELLED' &&
        isPaidPaymentStatus(paymentStatus) &&
        !isRefundedPayment(paymentStatus, booking.payment?.refunded);

      return {
        id: booking.id,
        bookingId: booking.id,
        bookingDate: booking.date.toISOString().split('T')[0],
        listingId: listing?.id,
        listingType,
        listingTitle: listing?.title || 'Unknown listing',
        customerName: fullName(booking.user),
        hostId: host?.id || null,
        hostName: fullName(host),
        locationId: location?.id || null,
        locationName: location?.name || '',
        countryName,
        locationHeadId: locationHead?.id || null,
        locationHeadName: fullName(locationHead),
        bookingStatus: booking.status,
        paymentStatus,
        commissionStatus: !revenueEligible
          ? 'not_eligible'
          : booking.status === 'COMPLETED'
            ? 'pending_review'
            : 'estimated',
        paidCommissionAmount: rolePaidCommission(booking, userRole, userId),
        revenueEligible,
        ...finance,
      };
    });

    const revenueRows = bookingFinance.filter((row) => row.revenueEligible);
    const completedRows = revenueRows.filter((row) => row.bookingStatus === 'COMPLETED');
    const scopedLocationCount = scope.hostId
      ? new Set(bookingFinance.map((row) => row.locationId).filter(Boolean)).size
      : totalLocations;
    const myEarnings = revenueRows.reduce((sum, row) => sum + roleEarning(row, userRole, userId), 0);
    const paidPayout = revenueRows.reduce((sum, row) => sum + Number(row.paidCommissionAmount || 0), 0);
    const grossBookingValue = revenueRows.reduce((sum, row) => sum + row.grossBookingValue, 0);
    const hostPayouts = revenueRows.reduce((sum, row) => sum + row.hostPayoutAmount, 0);
    const platformGrossCommission = revenueRows.reduce((sum, row) => sum + row.platformGrossCommission, 0);
    const commissionableNetRevenue = revenueRows.reduce((sum, row) => sum + row.commissionableNetRevenue, 0);
    const locationHeadCommissionPayable = revenueRows.reduce((sum, row) => sum + row.locationHeadCommissionAmount, 0);
    const mimiRetainedAmount = revenueRows.reduce((sum, row) => sum + row.mimiRetainedAmount, 0);

    const groupedListings = Array.from(
      bookingFinance.reduce((map, row) => {
        const key = `${row.listingType}:${row.listingId}`;
        const current = map.get(key) || {
          id: key,
          title: row.listingTitle,
          type: row.listingType,
          country: row.countryName,
          location: row.locationName,
          bookings: 0,
          revenue: 0,
          earnings: 0,
          rating: 0,
        };
        current.bookings += 1;
        current.revenue += row.revenueEligible ? row.grossBookingValue : 0;
        current.earnings += row.revenueEligible ? roleEarning(row, userRole, userId) : 0;
        map.set(key, current);
        return map;
      }, new Map<string, any>()).values()
    )
      .sort((a, b) => b.bookings - a.bookings)
      .slice(0, 5);

    const recentBookings = bookingFinance.slice(0, 5).map((row) => ({
      id: row.bookingId,
      experience: row.listingTitle,
      user: row.customerName,
      date: row.bookingDate,
      amount: row.grossBookingValue,
      type: row.listingType,
      country: row.countryName,
      location: row.locationName,
      earnings: roleEarning(row, userRole, userId),
    }));

    return NextResponse.json({
      scope: {
        role: userRole,
        userId,
        period: dateRange.label,
        range: dateRange.range,
        startDate: dateRange.start.toISOString(),
        endDate: dateRange.end.toISOString(),
        locationIds: scope.locationIds,
        countryId: scope.countryId,
      },
      overview: {
        totalUsers,
        totalBookings: bookingFinance.length,
        experienceBookings: bookingFinance.filter((row) => row.listingType === 'EXPERIENCE').length,
        eventBookings: bookingFinance.filter((row) => row.listingType === 'EVENT').length,
        completedBookings: completedRows.length,
        confirmedBookings: revenueRows.filter((row) => row.bookingStatus === 'CONFIRMED').length,
        totalRevenue: grossBookingValue,
        grossBookingValue,
        hostPayouts,
        platformGrossCommission,
        commissionableNetRevenue,
        locationHeadCommissionPayable,
        mimiRetainedAmount,
        myEarnings,
        pendingPayout: Math.max(0, myEarnings - paidPayout),
        paidPayout,
        cancelledRefundedBookings: bookingFinance.filter((row) => !row.revenueEligible).length,
        activeHosts: activeHostIds.size,
        activeListings: totalExperiences + totalEvents,
        totalExperiences,
        totalEvents,
        totalLocations: scopedLocationCount,
        averageRating: 0,
      },
      bookingFinance: bookingFinance.slice(0, 100),
      recentBookings,
      topExperiences: groupedListings.filter((listing) => listing.type === 'EXPERIENCE'),
      topEvents: groupedListings.filter((listing) => listing.type === 'EVENT'),
    });
  } catch (error) {
    console.error('[Analytics API] Error fetching analytics:', error);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
