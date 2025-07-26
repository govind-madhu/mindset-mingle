import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    // Overview
    const [totalUsers, totalBookings, totalRevenue, totalExperiences, totalLocations, averageRating] = await Promise.all([
      prisma.user.count(), 
      prisma.booking.count(),
      prisma.payment.aggregate({ _sum: { amount: true } }).then(r => r._sum.amount || 0),
      prisma.experience.count(),
      prisma.location.count(),
      prisma.review.aggregate({ _avg: { rating: true } }).then(r => Number(r._avg.rating?.toFixed(1)) || 0)
    ]);

    // Recent Bookings (last 5)
    const recentBookings = await prisma.booking.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        experience: { select: { title: true } },
        user: { select: { firstName: true, lastName: true } },
        payment: { select: { amount: true } }
      }
    });
    const formattedRecentBookings = recentBookings.map(b => ({
      id: b.id,
      experience: b.experience?.title || '',
      user: `${b.user.firstName} ${b.user.lastName}`,
      date: b.date.toISOString().split('T')[0],
      amount: b.payment?.amount || 0
    }));

    // Top Experiences (by bookings)
    const topExperiencesRaw = await prisma.experience.findMany({
      include: {
        bookings: true,
        reviews: true
      }
    });
    const topExperiences = topExperiencesRaw
      .map(exp => ({
        id: exp.id,
        title: exp.title,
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
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
