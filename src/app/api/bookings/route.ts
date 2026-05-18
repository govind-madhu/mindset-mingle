import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerSession } from "next-auth/next";
import { authOptions } from '@/lib/auth';
import { cookies } from 'next/headers';
import prisma from '@/lib/prisma';
import { calculateBookingFinance, extractPaymentGatewayFee } from '@/lib/bookingFinance';
export const dynamic = "force-dynamic";

// Schema for creating a booking
const createBookingSchema = z.object({
  experienceId: z.string(),
  date: z.string().refine((date) => {
    const selectedDate = new Date(date);
    const today = new Date();
    return selectedDate >= today;
  }, 'Booking date must be in the future'),
  guests: z.number().min(1),
});

export async function GET(request: Request) {
  try {
    let userId: string | undefined = undefined;
    let userRole: string | undefined = undefined;
    let userCountryId: string | undefined = undefined;
    let userLocationIds: string[] = [];

    // First, try to get user from NextAuth session
    const session = await getServerSession(authOptions);
    if (session?.user?.id) {
      userId = session.user.id;
    } else {
      // Fallback to legacy auth methods
      // Try cookie auth
      const cookieStore = cookies();
      const userCookie = cookieStore.get('user');
      if (userCookie) {
        try {
          const user = JSON.parse(decodeURIComponent(userCookie.value));
          userId = user.id;
        } catch { }
      }

      // Try JWT token auth if no cookie
      if (!userId) {
        try {
          const cookieHeader = request.headers.get('cookie') || '';
          const token = cookieHeader
            .split(';')
            .map((c) => c.trim())
            .find((c) => c.startsWith('auth-token='))
            ?.split('=')[1];
          if (token) {
            const jwt = await import('jsonwebtoken');
            const decoded: any = jwt.verify(token, process.env.JWT_SECRET!);
            userId = decoded?.userId;
          }
        } catch { }
      }
    }

    if (userId) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { role: { select: { name: true } } },
      });
      userRole = user?.role?.name;
      userCountryId = user?.locationCountryId || undefined;
      userLocationIds = user?.locationIds || [];
    }

    // Ensure user is authenticated
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Build where clause based on role
    let where: any = {};
    const { searchParams } = new URL(request.url);
    const view = searchParams.get('view');

    if (view === 'my_bookings') {
      // If asking for personal bookings, return bookings where the user is the customer
      where = { userId };
    } else if (userRole === 'HOST') {
      // HOST: Only see bookings for their own experiences/events
      const hostExperiences = await prisma.experience.findMany({
        where: { hostId: userId },
        select: { id: true }
      });
      const hostEvents = await prisma.event.findMany({
        where: { hostId: userId },
        select: { id: true }
      });

      where = {
        OR: [
          { experienceId: { in: hostExperiences.map(e => e.id) } },
          { eventId: { in: hostEvents.map(e => e.id) } }
        ]
      };
    } else if (userRole === 'SUBLOCATION_PARTNER') {
      // SUBLOCATION_PARTNER: See bookings for experiences/events in their locations
      const assignedLocations = await prisma.location.findMany({
        where: {
          OR: [
            { locationHeadId: userId },
            ...(userLocationIds.length ? [{ id: { in: userLocationIds } }] : []),
          ],
        },
        select: { id: true },
      });
      const assignedLocationIds = Array.from(new Set(assignedLocations.map((location) => location.id)));

      where = assignedLocationIds.length
        ? {
            OR: [
              {
                experience: {
                  locationId: { in: assignedLocationIds }
                }
              },
              {
                event: {
                  locationId: { in: assignedLocationIds }
                }
              }
            ]
          }
        : { id: '__no_bookings__' };
    } else if (userRole === 'COUNTRY_HEAD' && userCountryId) {
      // COUNTRY_HEAD: See bookings for experiences/events in their country
      where = {
        OR: [
          {
            experience: {
              countryId: userCountryId
            }
          },
          {
            event: {
              location: {
                countryId: userCountryId
              }
            }
          }
        ]
      };
    } else if (userRole === 'CUSTOMER' && userId) {
      // CUSTOMER: Only see their own bookings
      where = {
        userId: userId
      };
    } else if (userId && !userRole) {
      // Fallback: Users without specific role (default customers) see their own bookings
      where = {
        userId: userId
      };
    }
    // ADMIN: See all bookings (where = {})

    console.log('[bookings] User info:', { userId, userRole, userCountryId, userLocationIds });
    console.log('[bookings] Query where clause:', where);

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        experience: {
          select: {
            id: true,
            title: true,
            price: true,
            countryId: true,
            locationId: true,
            location: {
              select: {
                name: true,
                countryId: true,
                locationHeadId: true,
                locationHead: {
                  select: { id: true, commissionPercentage: true }
                }
              }
            },
            host: {
              select: {
                id: true,
                commissionPercentage: true,
              }
            },
            media: {
              where: { type: 'IMAGE' },
              select: { url: true },
              take: 1
            },
            reviews: {
              select: { id: true, userId: true, rating: true, comment: true, createdAt: true }
            },
          },
        },
        event: {
          select: {
            id: true,
            title: true,
            price: true,
            imageUrl: true,
            thumbnailUrl: true,
            locationId: true,
            hostId: true,
            host: {
              select: {
                id: true,
                commissionPercentage: true,
              }
            },
            location: {
              select: {
                name: true,
                countryId: true,
                locationHeadId: true,
                locationHead: {
                  select: { id: true, commissionPercentage: true }
                }
              }
            },
            reviews: {
              select: { id: true, userId: true, rating: true, comment: true, createdAt: true }
            },
          }
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        payment: {
          select: {
            id: true,
            amount: true,
            status: true,
            paymentMethod: true,
            razorpayOrderId: true,
            createdAt: true,
            paymentType: true,
            remainingAmount: true,
            refunded: true,
            gatewayResponse: true,
          },
        },
        commission: {
          select: {
            id: true,
            userId: true,
            roleLevel: true,
            commissionAmount: true,
          },
        },
      },
      orderBy: [
        { createdAt: 'desc' },
        { date: 'desc' },
      ],
    });

    console.log('[bookings] Found bookings:', bookings.length, bookings.map(b => ({ id: b.id, userId: b.userId, status: b.status, experienceTitle: b.experience?.title })));

    // Transform for frontend, including finance fallback so dashboards do not display the raw commission percentage as earnings.
    const formatted = bookings.map((b) => {
      const host = b.experience?.host || b.event?.host || null;
      const locationHead = b.experience?.location?.locationHead || b.event?.location?.locationHead || null;
      const grossBookingValue = Number(b.totalPrice ?? b.payment?.amount ?? 0);
      const finance = calculateBookingFinance({
        grossBookingValue,
        hostPlatformCommissionPercent: host?.commissionPercentage,
        hasLocationHead: Boolean(locationHead?.id),
        locationHeadCommissionPercent: locationHead?.commissionPercentage,
        paymentGatewayFee: extractPaymentGatewayFee(b.payment?.gatewayResponse),
      });

      return {
        ...b,
        finance: {
          ...finance,
          hostId: host?.id || null,
          locationHeadId: locationHead?.id || null,
        },
        experience: b.experience
          ? {
              ...b.experience,
              imageUrl: b.experience.media[0]?.url ?? '',
              location: b.experience.location?.name ?? '',
              rating: b.experience.reviews.length
                ? b.experience.reviews.reduce((a: number, r: { rating: number }) => a + r.rating, 0) / b.experience.reviews.length
                : 0,
              reviewCount: b.experience.reviews.length,
              userReview: b.experience.reviews.find((review: any) => review.userId === userId) || null,
            }
          : null,
        event: b.event
          ? {
              ...b.event,
              rating: b.event.reviews.length
                ? b.event.reviews.reduce((a: number, r: { rating: number }) => a + r.rating, 0) / b.event.reviews.length
                : 0,
              reviewCount: b.event.reviews.length,
              userReview: b.event.reviews.find((review: any) => review.userId === userId) || null,
            }
          : null,
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    const err = error as any;
    if (err?.code === 'P1001') {
      console.warn('[bookings] Database temporarily unreachable (P1001).');
      return NextResponse.json(
        { error: 'Database is waking up. Please retry in a few seconds.' },
        { status: 503 }
      );
    }

    console.error('Error fetching bookings:', err?.message || err);
    return NextResponse.json(
      { error: 'Failed to fetch bookings' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validatedData = createBookingSchema.parse(body);

    // Get the user ID from the session (you'll need to implement authentication)
    const userId = 'user-id'; // Replace with actual user ID from session

    // Get the experience to calculate the total price
    const experience = await prisma.experience.findUnique({
      where: {
        id: validatedData.experienceId,
      },
    });

    if (!experience) {
      return NextResponse.json(
        { error: 'Experience not found' },
        { status: 404 }
      );
    }

    // Calculate total price
    const totalPrice = experience.price * validatedData.guests;

    // Create the booking
    const booking = await prisma.booking.create({
      data: {
        userId,
        experienceId: validatedData.experienceId,
        date: new Date(validatedData.date),
        participants: validatedData.guests,
        time: '09:00',
        // totalPrice,
        status: 'PENDING',
      },
      include: {
        experience: {
          select: {
            id: true,
            title: true,
            // imageUrl: true,
            price: true,
            location: {
              select: { name: true }
            },
            media: {
              where: { type: 'IMAGE' },
              select: { url: true },
              take: 1
            },
            reviews: {
              select: { rating: true }
            },
          },
        },
      },
    });

    return NextResponse.json(booking);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error creating booking:', error);
    return NextResponse.json(
      { error: 'Failed to create booking' },
      { status: 500 }
    );
  }
}
