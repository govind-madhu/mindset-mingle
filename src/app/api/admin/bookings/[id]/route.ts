import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { status } = body;

    // Validate status
    if (!['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'].includes(status)) {
      return NextResponse.json(
        { error: 'Invalid status' },
        { status: 400 }
      );
    }

    // Decode user from auth-token cookie
    let userId: string | undefined = undefined;
    let userRole: string | undefined = undefined;
    let userCountryId: string | undefined = undefined;
    let userLocationIds: string[] = [];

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
    } catch {}

    if (userId) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { role: { select: { name: true } } },
      });
      userRole = user?.role?.name;
      userCountryId = user?.locationCountryId || undefined;
      userLocationIds = user?.locationIds || [];
    }

    // Check if the booking exists
    const existingBooking = await prisma.booking.findUnique({
      where: {
        id: params.id,
      },
      select: {
        id: true,
        experienceId: true,
        eventId: true,
        status: true,
      }
    });

    if (!existingBooking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    // Fetch permission-related data based on booking type
    let experienceData: { hostId: string; countryId: string; locationId: string } | null = null;
    let eventData: { hostId: string; locationId: string; countryId: string } | null = null;

    if (existingBooking.experienceId) {
      const exp = await prisma.experience.findUnique({
        where: { id: existingBooking.experienceId },
        select: {
          hostId: true,
          countryId: true,
          locationId: true,
        }
      });
      experienceData = exp;
    }

    if (existingBooking.eventId) {
      const evt = await prisma.event.findUnique({
        where: { id: existingBooking.eventId },
        select: {
          hostId: true,
          locationId: true,
        }
      });
      
      if (evt) {
        const location = await prisma.location.findUnique({
          where: { id: evt.locationId },
          select: { countryId: true }
        });
        eventData = {
          hostId: evt.hostId,
          locationId: evt.locationId,
          countryId: location?.countryId || ''
        };
      }
    }

    // Role-based permission check
    if (userRole === 'HOST') {
      // HOST can only update their own bookings
      const isOwnBooking = 
        (experienceData && experienceData.hostId === userId) ||
        (eventData && eventData.hostId === userId);
      
      if (!isOwnBooking) {
        return NextResponse.json(
          { error: 'You do not have permission to update this booking' },
          { status: 403 }
        );
      }
    } else if (userRole === 'SUBLOCATION_PARTNER') {
      // SUBLOCATION_PARTNER can only update bookings in their locations
      const isInLocation = 
        (experienceData && userLocationIds.includes(experienceData.locationId)) ||
        (eventData && userLocationIds.includes(eventData.locationId));
      
      if (!isInLocation) {
        return NextResponse.json(
          { error: 'You do not have permission to update this booking' },
          { status: 403 }
        );
      }
    } else if (userRole === 'COUNTRY_HEAD') {
      // COUNTRY_HEAD can only update bookings in their country
      const isInCountry = 
        (experienceData && experienceData.countryId === userCountryId) ||
        (eventData && eventData.countryId === userCountryId);
      
      if (!isInCountry) {
        return NextResponse.json(
          { error: 'You do not have permission to update this booking' },
          { status: 403 }
        );
      }
    }
    // ADMIN has full access

    // Update the booking status
    const updatedBooking = await prisma.booking.update({
      where: {
        id: params.id,
      },
      data: {
        status,
      },
    });

    // Fetch the complete booking data with includes
    const completeBooking = await prisma.booking.findUnique({
      where: {
        id: params.id,
      },
      include: {
        experience: existingBooking.experienceId ? {
          select: {
            id: true,
            title: true,
            media: {
              where: {
                type: 'IMAGE',
              },
              select: {
                id: true,
                url: true,
                type: true,
              },
              take: 1,
            },
          },
        } : false,
        event: existingBooking.eventId ? {
          select: {
            id: true,
            title: true,
            imageUrl: true,
            thumbnailUrl: true,
          }
        } : false,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        payment: {
          select: {
            id: true,
            amount: true,
            status: true,
          },
        },
      },
    });

    return NextResponse.json(completeBooking);
  } catch (error) {
    console.error('Error updating booking status:', error);
    console.error('Error details:', error instanceof Error ? error.message : String(error));
    console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace');
    return NextResponse.json(
      { error: 'Failed to update booking status', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
} 