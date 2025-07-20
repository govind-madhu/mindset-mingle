import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const event = await prisma.event.findUnique({
      where: { id: params.id },
      include: {
        host: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            bio: true,
            profilePicture: true,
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
        },
      },
    });

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // Calculate available spots
    const bookedSpots = event.bookings.reduce((total: number, booking: any) => {
      return total + (booking.status === 'CONFIRMED' ? booking.participants : 0);
    }, 0);
    
    const availableSpots = event.maxParticipants - bookedSpots;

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
      agenda: event.agenda,
      host: {
        id: event.host?.id,
        name: `${event.host?.firstName || ''} ${event.host?.lastName || ''}`.trim(),
        email: event.host?.email,
        bio: event.host?.bio,
        profilePicture: event.host?.profilePicture,
      },
      location: event.location,
      bookings: event.bookings,
      reviews: event.reviews.map(review => ({
        id: review.id,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
        user: {
          name: `${review.user?.firstName || ''} ${review.user?.lastName || ''}`.trim(),
          profilePicture: review.user?.profilePicture,
        },
      })),
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
    };

    return NextResponse.json(formattedEvent);
  } catch (error) {
    console.error('Error fetching event:', error);
    return NextResponse.json({ error: 'Server error', details: String(error) }, { status: 500 });
  }
}
