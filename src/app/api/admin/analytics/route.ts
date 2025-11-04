import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const userRole = searchParams.get('userRole');

    // If COUNTRY_HEAD, get their country and filter data
    let countryFilter = {};
    let locationFilter = {};
    
    if (userRole === 'COUNTRY_HEAD' && userId) {
      // Find the country that this COUNTRY_HEAD manages
      const country = await prisma.country.findFirst({
        where: { countryHeadId: userId },
        select: { id: true, name: true }
      });

      if (country) {
        countryFilter = { countryId: country.id };
      } else {
        // If no country found, return empty data
        return NextResponse.json({
          overview: {
            totalUsers: 0,
            totalBookings: 0,
            totalRevenue: 0,
            totalExperiences: 0,
            totalLocations: 0,
            averageRating: 0
          },
          recentBookings: [],
          topExperiences: []
        });
      }
    }

    // If SUBLOCATION_PARTNER, get their location and filter data
    if (userRole === 'SUBLOCATION_PARTNER' && userId) {
      // Find the location that this SUBLOCATION_PARTNER manages
      const location = await prisma.location.findFirst({
        where: { locationHeadId: userId },
        select: { id: true, name: true, country: { select: { name: true } } }
      });

      if (location) {
        locationFilter = { locationId: location.id };
      } else {
        // If no location found, return empty data
        return NextResponse.json({
          overview: {
            totalUsers: 0,
            totalBookings: 0,
            totalRevenue: 0,
            totalExperiences: 0,
            totalLocations: 0,
            averageRating: 0
          },
          recentBookings: [],
          topExperiences: []
        });
      }
    }

    // Overview - filter by country if COUNTRY_HEAD, by location if SUBLOCATION_PARTNER
    const [totalUsers, totalBookings, totalRevenue, totalExperiences, totalLocations, averageRating] = await Promise.all([
      // For COUNTRY_HEAD, count users in their country's locations
      // For SUBLOCATION_PARTNER, count users (all users since they manage hosts)
      userRole === 'COUNTRY_HEAD' && userId ? 
        prisma.user.count({
          where: {
            OR: [
              { role: { name: 'CUSTOMER' } }, // All customers
              { role: { name: 'HOST' } }, // All hosts
              { role: { name: 'SUBLOCATION_PARTNER' } } // All location partners
            ]
          }
        }) : 
        userRole === 'SUBLOCATION_PARTNER' && userId ?
        prisma.user.count({
          where: {
            OR: [
              { role: { name: 'CUSTOMER' } }, // All customers
              { role: { name: 'HOST' } }, // All hosts
            ]
          }
        }) :
        prisma.user.count(),
      
      // For COUNTRY_HEAD, count bookings for experiences in their country
      // For SUBLOCATION_PARTNER, count bookings for experiences in their location
      userRole === 'COUNTRY_HEAD' && userId ?
        prisma.booking.count({
          where: {
            experience: countryFilter
          }
        }) :
        userRole === 'SUBLOCATION_PARTNER' && userId ?
        prisma.booking.count({
          where: {
            experience: locationFilter
          }
        }) :
        prisma.booking.count(),
      
      // For COUNTRY_HEAD, sum payments for bookings in their country
      // For SUBLOCATION_PARTNER, sum payments for bookings in their location
      userRole === 'COUNTRY_HEAD' && userId ?
        prisma.payment.aggregate({
          where: {
            booking: {
              experience: countryFilter
            }
          },
          _sum: { amount: true }
        }).then(r => r._sum.amount || 0) :
        userRole === 'SUBLOCATION_PARTNER' && userId ?
        prisma.payment.aggregate({
          where: {
            booking: {
              experience: locationFilter
            }
          },
          _sum: { amount: true }
        }).then(r => r._sum.amount || 0) :
        prisma.payment.aggregate({ _sum: { amount: true } }).then(r => r._sum.amount || 0),
      
      // For COUNTRY_HEAD, count experiences in their country
      // For SUBLOCATION_PARTNER, count experiences in their location
      userRole === 'COUNTRY_HEAD' && userId ?
        prisma.experience.count({ where: countryFilter }) :
        userRole === 'SUBLOCATION_PARTNER' && userId ?
        prisma.experience.count({ where: locationFilter }) :
        prisma.experience.count(),
      
      // For COUNTRY_HEAD, count locations in their country
      // For SUBLOCATION_PARTNER, count their location (should be 1)
      userRole === 'COUNTRY_HEAD' && userId ?
        prisma.location.count({ where: countryFilter }) :
        userRole === 'SUBLOCATION_PARTNER' && userId ?
        1 : // SUBLOCATION_PARTNER manages only their location
        prisma.location.count(),
      
      // For COUNTRY_HEAD, average rating for experiences in their country
      // For SUBLOCATION_PARTNER, average rating for experiences in their location
      userRole === 'COUNTRY_HEAD' && userId ?
        prisma.review.aggregate({
          where: {
            experience: countryFilter
          },
          _avg: { rating: true }
        }).then(r => Number(r._avg.rating?.toFixed(1)) || 0) :
        userRole === 'SUBLOCATION_PARTNER' && userId ?
        prisma.review.aggregate({
          where: {
            experience: locationFilter
          },
          _avg: { rating: true }
        }).then(r => Number(r._avg.rating?.toFixed(1)) || 0) :
        prisma.review.aggregate({ _avg: { rating: true } }).then(r => Number(r._avg.rating?.toFixed(1)) || 0)
    ]);

    // Recent Bookings - filter by country if COUNTRY_HEAD, by location if SUBLOCATION_PARTNER
    const recentBookings = await prisma.booking.findMany({
      where: userRole === 'COUNTRY_HEAD' && userId ? {
        experience: countryFilter
      } : userRole === 'SUBLOCATION_PARTNER' && userId ? {
        experience: locationFilter
      } : {},
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        experience: { 
          select: { 
            title: true,
            country: { select: { name: true } },
            location: { select: { name: true } }
          } 
        },
        user: { select: { firstName: true, lastName: true } },
        payment: { select: { amount: true } }
      }
    });
    
    const formattedRecentBookings = recentBookings.map(b => ({
      id: b.id,
      experience: b.experience?.title || '',
      country: b.experience?.country?.name || '',
      location: b.experience?.location?.name || '',
      user: `${b.user.firstName} ${b.user.lastName}`,
      date: b.date.toISOString().split('T')[0],
      amount: b.payment?.amount || 0
    }));

    // Top Experiences - filter by country if COUNTRY_HEAD, by location if SUBLOCATION_PARTNER
    const topExperiencesRaw = await prisma.experience.findMany({
      where: userRole === 'COUNTRY_HEAD' && userId ? countryFilter : 
             userRole === 'SUBLOCATION_PARTNER' && userId ? locationFilter : {},
      include: {
        bookings: true,
        reviews: true,
        country: { select: { name: true } },
        location: { select: { name: true } }
      }
    });
    
    const topExperiences = topExperiencesRaw
      .map(exp => ({
        id: exp.id,
        title: exp.title,
        country: exp.country?.name || '',
        location: exp.location?.name || '',
        bookings: exp.bookings.length,
        revenue: exp.bookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0),
        rating: exp.reviews.length ? (exp.reviews.reduce((sum, r) => sum + r.rating, 0) / exp.reviews.length).toFixed(1) : 0
      }))
      .sort((a, b) => b.bookings - a.bookings)
      .slice(0, 5);

    return NextResponse.json({
      overview: {
        totalUsers,
        totalBookings,
        totalRevenue,
        totalExperiences,
        totalLocations,
        averageRating
      },
      recentBookings: formattedRecentBookings,
      topExperiences
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    // Return default values instead of error to prevent frontend issues
    return NextResponse.json({
      overview: {
        totalUsers: 0,
        totalBookings: 0,
        totalRevenue: 0,
        totalExperiences: 0,
        totalLocations: 0,
        averageRating: 0
      },
      recentBookings: [],
      topExperiences: []
    });
  }
}
