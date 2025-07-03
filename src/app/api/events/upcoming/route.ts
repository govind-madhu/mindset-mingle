import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const events = await prisma.event.findMany({
  where: {
    dateTime: {
      gte: new Date(),
    },
    status: 'ACTIVE',
  },
  include: {
    host: {
      select: {
        firstName: true,
        lastName: true,
      },
    },
    location: {
      select: {
        name: true, // or any other fields you want from Location
      },
    },
    bookings: {
      select: {
        id: true,
      },
    },
  },
  orderBy: {
    dateTime: 'asc',
  },
  take: 4,
});


    const formattedEvents = events.map(event => ({
      id: event.id,
      title: event.title,
      date: event.dateTime.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }),
      location: event.location,
      host: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
      price: event.price,
      spotsLeft: event.maxParticipants - event.bookings.length,
      // imageUrl: event.imageUrl,
    }));

    return NextResponse.json(formattedEvents);
  } catch (error) {
    console.error('Error fetching upcoming events:', error);
    return NextResponse.json(
      { error: 'Failed to fetch upcoming events' },
      { status: 500 }
    );
  }
} 