import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const events = await prisma.event.findMany({
      where: {
        date: {
          gte: new Date(),
        },
        status: 'ACTIVE',
      },
      include: {
        organizer: {
          select: {
            name: true,
          },
        },
        bookings: {
          select: {
            id: true,
          },
        },
      },
      orderBy: {
        date: 'asc',
      },
      take: 4,
    });

    const formattedEvents = events.map(event => ({
      id: event.id,
      title: event.title,
      date: event.date.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }),
      location: event.location,
      organizer: event.organizer.name,
      price: event.price,
      spotsLeft: event.maxCapacity - event.bookings.length,
      imageUrl: event.imageUrl,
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