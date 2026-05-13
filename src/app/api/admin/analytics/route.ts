import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '@/lib/apiAuth';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    // Require authentication - only admins and authorized roles
    const authResult = await requireAuth(request, ['ADMIN', 'SUPER_ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST']);
    if (authResult.error) return authResult.error;
    const authUser = authResult.user!;
    const userId = authUser.userId;
    const userRole = authUser.role;

    console.log('[Analytics API] Request received:', { userId, userRole });

    // Role-based filtering
    let countryFilter: any = {};
    let locationFilter: any = {};
    let hostFilter: any = {};
    let eventHostFilter: any = {};

    const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(userRole!);

    if (!isAdmin) {
      if (userRole === 'COUNTRY_HEAD' && userId) {
        const country = await prisma.country.findFirst({
          where: { countryHeadId: userId },
          select: { id: true }
        });
        if (country) countryFilter = { countryId: country.id };
      } else if (userRole === 'SUBLOCATION_PARTNER' && userId) {
        const location = await prisma.location.findFirst({
          where: { locationHeadId: userId },
          select: { id: true }
        });
        if (location) locationFilter = { locationId: location.id };
      } else if (userRole === 'HOST' && userId) {
        hostFilter = { hostId: userId };
        eventHostFilter = { hostId: userId };
      }
    }

    // Determine if we should apply any filters
    const hasFilters = Object.keys(countryFilter).length > 0 || 
                      Object.keys(locationFilter).length > 0 || 
                      Object.keys(hostFilter).length > 0;

    const bookingWhere = hasFilters ? {
      OR: [
        { experience: { ...countryFilter, ...locationFilter, ...hostFilter } },
        { event: { ...countryFilter, ...locationFilter, ...eventHostFilter } }
      ]
    } : {};

    // Overview data
    const [
      totalUsers, 
      experienceBookings, 
      eventBookings,
      totalRevenue, 
      totalExperiences, 
      totalEvents,
      totalLocations, 
      averageRating
    ] = await Promise.all([
      // Total Users (Only for platform admins, hide for Host/Partner)
      isAdmin || userRole === 'COUNTRY_HEAD' ? prisma.user.count() : 0,
      
      // Experience Bookings
      prisma.booking.count({
        where: {
          experienceId: { not: null },
          experience: hasFilters ? {
            ...countryFilter,
            ...locationFilter,
            ...hostFilter
          } : {}
        }
      }),

      // Event Bookings
      prisma.booking.count({
        where: {
          eventId: { not: null },
          event: hasFilters ? {
            ...countryFilter,
            ...locationFilter,
            ...eventHostFilter
          } : {}
        }
      }),
      
      // Total Revenue
      prisma.payment.aggregate({
        where: {
          booking: bookingWhere
        },
        _sum: { amount: true }
      }).then(r => r._sum?.amount || 0),
      
      // Total Experiences
      prisma.experience.count({ 
        where: hasFilters ? { ...countryFilter, ...locationFilter, ...hostFilter } : {}
      }),

      // Total Events
      prisma.event.count({ 
        where: hasFilters ? { ...countryFilter, ...locationFilter, ...eventHostFilter } : {}
      }),
      
      // Total Locations (Capped for specific roles)
      ['HOST', 'SUBLOCATION_PARTNER'].includes(userRole!) ? 1 :
      prisma.location.count({ where: countryFilter }),
      
      // Average Rating (Experience)
      prisma.review.aggregate({
        where: {
          experience: hasFilters ? { ...countryFilter, ...locationFilter, ...hostFilter } : {}
        },
        _avg: { rating: true }
      }).then(r => Number(r._avg?.rating?.toFixed(1)) || 0)
    ]);

    // Fetch top experiences
    const topExperiencesRaw = await prisma.experience.findMany({
      where: hasFilters ? { ...countryFilter, ...locationFilter, ...hostFilter } : {},
      include: {
        bookings: {
          include: {
            payment: true,
            commission: true,
          }
        },
        reviews: true,
      }
    });

    const topExperiences = topExperiencesRaw
      .map(exp => {
        let earnings = 0;
        
        // Calculate earnings based on user role
        if (userRole === 'HOST' && userId) {
          // Host gets their commission (amount after platform takes advance)
          earnings = exp.bookings.reduce((sum: number, b: any) => {
            const hostCommission = b.commission?.find((c: any) => c.userId === userId && c.roleLevel === 'HOST');
            return sum + (hostCommission?.commissionAmount || 0);
          }, 0);
        } else if (isAdmin) {
          // Admin gets the advance amount from each booking (platform's share)
          earnings = exp.bookings.reduce((sum: number, b: any) => {
            const payment = b.payment;
            if (payment && payment.paymentType === 'ADVANCE') {
              return sum + (payment.amount || 0);
            } else if (payment && payment.paymentType === 'FULL') {
              // For full payments, platform gets commission from commission records
              const adminCommission = b.commission?.find((c: any) => c.roleLevel === 'ADMIN');
              return sum + (adminCommission?.commissionAmount || 0);
            }
            return sum;
          }, 0);
        }

        return {
          id: exp.id,
          title: exp.title,
          bookings: exp.bookings.length,
          revenue: exp.bookings.reduce((sum: number, b: any) => sum + (b.totalPrice || 0), 0),
          rating: exp.reviews.length ? (exp.reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / exp.reviews.length).toFixed(1) : 0,
          earnings: earnings
        };
      })
      .sort((a, b) => b.bookings - a.bookings)
      .slice(0, 5);

    // Fetch top events
    const topEventsRaw = await prisma.event.findMany({
      where: hasFilters ? { ...countryFilter, ...locationFilter, ...eventHostFilter } : {},
      include: {
        bookings: true,
        reviews: true,
      }
    });

    const topEvents = topEventsRaw
      .map(ev => ({
        id: ev.id,
        title: ev.title,
        bookings: ev.bookings.length,
        revenue: ev.bookings.reduce((sum: number, b: any) => sum + (b.totalPrice || 0), 0),
        rating: ev.reviews.length ? (ev.reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / ev.reviews.length).toFixed(1) : 0
      }))
      .sort((a, b) => b.bookings - a.bookings)
      .slice(0, 5);

    // Recent Bookings - filter by host, country, or location
    const recentBookings = await prisma.booking.findMany({
      where: bookingWhere,
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        experience: { 
          select: { title: true } 
        },
        event: {
          select: { title: true }
        },
        user: { select: { firstName: true, lastName: true } },
        payment: { select: { amount: true } }
      }
    });
    
    const formattedRecentBookings = recentBookings.map(b => ({
      id: b.id,
      experience: b.experience?.title || b.event?.title || 'Unknown',
      user: `${b.user.firstName} ${b.user.lastName}`,
      date: b.date.toISOString().split('T')[0],
      amount: b.payment?.amount || 0,
      type: b.eventId ? 'EVENT' : 'EXPERIENCE'
    }));
 
    console.log('[Analytics API] Success:', {
      totalUsers,
      experienceBookings,
      eventBookings,
      totalRevenue,
      totalExperiences,
      totalEvents,
      recentBookingsCount: formattedRecentBookings.length,
      topExperiencesCount: topExperiences.length,
      topEventsCount: topEvents.length
    });

    return NextResponse.json({
      overview: {
        totalUsers,
        experienceBookings,
        eventBookings,
        totalRevenue,
        totalExperiences,
        totalEvents,
        totalLocations,
        averageRating
      },
      recentBookings: formattedRecentBookings,
      topExperiences,
      topEvents
    });
  } catch (error) {
    console.error('[Analytics API] Error fetching analytics:', error);
    console.error('[Analytics API] Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Unknown error',
      overview: {
        totalUsers: 0,
        experienceBookings: 0,
        eventBookings: 0,
        totalRevenue: 0,
        totalExperiences: 0,
        totalEvents: 0,
        totalLocations: 0,
        averageRating: 0
      },
      recentBookings: [],
      topExperiences: [],
      topEvents: []
    }, { status: 500 });
  }
}
