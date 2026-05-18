import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { date } from 'zod';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

type EventWithRelations = {
  id: string;
  title: string;
  description: string;
  dateTime: Date;
  price: number;
  maxParticipants: number;
  status: string;
  type: string;
  imageUrl: string | null;
  thumbnailUrl: string | null;
  agenda: string[];
  venue: string | null;
  locationLink: string | null;
  duration: string | null;
  ageLimit: number | null;
  createdAt: Date;
  updatedAt: Date;
  host: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    bio: string | null;
    profilePicture: string | null;
    commissionPercentage: number;
  } | null;
  location: {
    id: string;
    name: string;
    description: string | null;
  } | null;
  bookings: {
    id: string;
    userId: string;
    participants: number;
    totalPrice: number | null;
    status: string;
    createdAt: Date;
  }[];
  reviews: {
    id: string;
    rating: number;
    comment: string | null;
    createdAt: Date;
    user: {
      firstName: string;
      lastName: string;
      profilePicture: string | null;
    } | null;
  }[];
};

type EventWithBookings = {
  id: string;
  title: string;
  description: string;
  dateTime: Date;
  price: number;
  maxParticipants: number;
  status: string;
  type: string;
  imageUrl: string | null;
  agenda: string[];
  createdAt: Date;
  updatedAt: Date;
  locationId: string;
  hostId: string;
  bookings: {
    id: string;
    userId: string;
    participants: number;
    totalPrice: number | null;
    status: string;
    createdAt: Date;
  }[];
};

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const eventId = parseInt(params.id, 10);
    if (isNaN(eventId)) {
      return NextResponse.json({ error: 'Invalid event ID' }, { status: 400 });
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        host: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            bio: true,
            profilePicture: true,
            commissionPercentage: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
        bookings: {
          select: {
            id: true,
            userId: true,
            participants: true,
            totalPrice: true,
            status: true,
            createdAt: true,
          },
        },
        media: {
          select: {
            id: true,
            url: true,
            type: true,
          },
        },
        reviews: {
          select: {
            id: true,
            rating: true,
            comment: true,
            createdAt: true,
            user: {
              select: {
                firstName: true,
                lastName: true,
                profilePicture: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    }) as EventWithRelations | null;

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // Calculate available spots.
    // Count both CONFIRMED and PENDING to prevent overselling when multiple users are mid-checkout.
    const bookedSpots = event.bookings.reduce((total: number, booking) => {
      const st = String(booking.status || '').toUpperCase();
      const countsAgainstCapacity = st === 'CONFIRMED' || st === 'PENDING' || st === 'COMPLETED';
      return total + (countsAgainstCapacity ? Number(booking.participants || 0) : 0);
    }, 0);

    const availableSpots = Math.max(0, Number(event.maxParticipants || 0) - bookedSpots);

    // Format the response
    const formattedEvent = {
      id: event.id,
      title: event.title,
      description: event.description,
      dateTime: event.dateTime,
      price: event.price,
      maxParticipants: event.maxParticipants,
      availableSpots,
      status: event.status,
      type: event.type,
      imageUrl: event.imageUrl,
      thumbnailUrl: (event as any).thumbnailUrl,
      agenda: event.agenda,
      venue: event.venue,
      locationLink: event.locationLink,
      duration: event.duration,
      ageLimit: event.ageLimit,
      paymentMethod: (event as any).paymentMethod || 'BOTH',
      host: {
        id: event.host?.id,
        name: `${event.host?.firstName || ''} ${event.host?.lastName || ''}`.trim(),
        email: event.host?.email,
        bio: event.host?.bio,
        profilePicture: event.host?.profilePicture,
        commissionPercentage: event.host?.commissionPercentage,
      },
      location: event.location,
      bookings: event.bookings,
      reviews: (event.reviews ?? []).map(review => ({
        id: review.id,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
        user: {
          name: `${review.user?.firstName || ''} ${review.user?.lastName || ''}`.trim(),
          profilePicture: review.user?.profilePicture,
        },
      })),
      avgRating: event.reviews?.length
        ? event.reviews.reduce((sum, review) => sum + review.rating, 0) / event.reviews.length
        : 0,
      reviewCount: event.reviews?.length || 0,
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
      dateRanges: (event as any).dateRanges || null,
      includes: (event as any).includes || [],
      gallery: Array.isArray((event as any).media) ? (event as any).media.map((m: any) => ({ id: m.id, url: m.url })) : [],
    };

    return NextResponse.json(formattedEvent);
  } catch (error) {
    console.error('Error fetching event:', error);
    return NextResponse.json({ error: 'Server error', details: String(error) }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const eventId = parseInt(params.id, 10);
    if (isNaN(eventId)) {
      return NextResponse.json({ error: 'Invalid event ID' }, { status: 400 });
    }

    // AuthZ: check user permissions
    const { searchParams } = new URL(req.url);
    const qpUserId = searchParams.get('userId');
    const qpUserRole = searchParams.get('userRole');
    const cookie = req.cookies.get('user')?.value;
    const cookieUser = (() => {
      if (!cookie) return null;
      try {
        const parsed = JSON.parse(decodeURIComponent(cookie));
        return { id: parsed?.id ? String(parsed.id) : null, role: parsed?.role ? String(parsed.role) : null };
      } catch {
        return null;
      }
    })();
    const effectiveUserId = qpUserId || cookieUser?.id || null;
    const effectiveUserRole = qpUserRole || cookieUser?.role || null;
    if (!effectiveUserId || !effectiveUserRole) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if event exists
    const existingEvent = await prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!existingEvent) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // Only ADMIN or the host can deactivate
    if (effectiveUserRole !== 'ADMIN') {
      const creatorId = (existingEvent as any).createdById || (existingEvent as any).hostId || null;
      if (!creatorId || creatorId !== effectiveUserId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    // Parse request body
    const body = await req.json();
    const { isDeactivated } = body;

    if (typeof isDeactivated !== 'boolean') {
      return NextResponse.json({ error: 'isDeactivated must be a boolean' }, { status: 400 });
    }

    // Update the event - when deactivating set status to INACTIVE, when reactivating set to ACTIVE
    const updatedEvent = await prisma.event.update({
      where: { id: eventId },
      data: { 
        isDeactivated,
        status: isDeactivated ? 'INACTIVE' : 'ACTIVE'
      },
    });

    return NextResponse.json({ 
      message: isDeactivated ? 'Event deactivated successfully' : 'Event reactivated successfully',
      event: updatedEvent
    }, { status: 200 });

  } catch (error) {
    console.error('Error updating event:', error);
    return NextResponse.json({ 
      error: 'Failed to update event', 
      details: String(error) 
    }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const eventId = parseInt(params.id, 10);
    if (isNaN(eventId)) {
      return NextResponse.json({ error: 'Invalid event ID' }, { status: 400 });
    }

    // AuthZ: only ADMIN or the creator/host can delete
    const { searchParams } = new URL(req.url);
    const qpUserId = searchParams.get('userId');
    const qpUserRole = searchParams.get('userRole');
    const cookie = req.cookies.get('user')?.value;
    const cookieUser = (() => {
      if (!cookie) return null;
      try {
        const parsed = JSON.parse(decodeURIComponent(cookie));
        return { id: parsed?.id ? String(parsed.id) : null, role: parsed?.role ? String(parsed.role) : null };
      } catch {
        return null;
      }
    })();
    const effectiveUserId = qpUserId || cookieUser?.id || null;
    const effectiveUserRole = qpUserRole || cookieUser?.role || null;
    if (!effectiveUserId || !effectiveUserRole) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if event exists
    const existingEvent = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        bookings: {
          select: {
            id: true,
            userId: true,
            participants: true,
            totalPrice: true,
            status: true,
            createdAt: true,
          },
        },
      },
    }) as EventWithBookings | null;

    if (!existingEvent) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    if (effectiveUserRole !== 'ADMIN') {
      const creatorId = (existingEvent as any).createdById || existingEvent.hostId || null;
      if (!creatorId || creatorId !== effectiveUserId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    // Check if event has any confirmed bookings
    const confirmedBookings = existingEvent.bookings.filter(booking => booking.status === 'CONFIRMED');
    if (confirmedBookings.length > 0) {
      return NextResponse.json({ 
        error: 'Cannot delete event with confirmed bookings' 
      }, { status: 400 });
    }

    // Delete the event (this will cascade delete related bookings due to foreign key constraints)
    await prisma.event.delete({
      where: { id: eventId }
    });

    return NextResponse.json({ 
      message: 'Event deleted successfully' 
    }, { status: 200 });

  } catch (error) {
    console.error('Error deleting event:', error);
    return NextResponse.json({ 
      error: 'Failed to delete event', 
      details: String(error) 
    }, { status: 500 });
  }
}
