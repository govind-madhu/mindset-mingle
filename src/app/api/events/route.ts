import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');
    const type = searchParams.get('type') || '';

    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      status: 'ACTIVE'
    };

    if (type) {
      where.type = type;
    }

    // Fetch events with related data
    const events = await prisma.event.findMany({
      where,
      include: {
        location: {
          select: {
            name: true
          }
        },
        host: {
          select: {
            firstName: true,
            lastName: true
          }
        }
      },
      orderBy: {
        dateTime: 'asc' // Show upcoming events first
      },
      skip,
      take: limit
    });

    // Get total count for pagination
    const total = await prisma.event.count({ where });

    // Transform the data to match the frontend interface
    const transformedEvents = events.map(event => ({
      id: event.id,
      title: event.title,
      description: event.description,
      price: event.price,
      locationName: event.location?.name || '',
      imageUrl: event.imageUrl,
      dateTime: event.dateTime.toISOString(),
      type: event.type,
      maxParticipants: event.maxParticipants,
      currentParticipants: 0, // You might want to calculate this from bookings
      host: event.host ? {
        firstName: event.host.firstName,
        lastName: event.host.lastName
      } : undefined,
      location: event.location ? {
        name: event.location.name
      } : undefined
    }));

    const hasMore = skip + limit < total;

    return NextResponse.json({
      events: transformedEvents,
      hasMore,
      total,
      page,
      limit
    });

  } catch (error) {
    console.error('Error fetching events:', error);
    return NextResponse.json(
      { error: 'Failed to fetch events' },
      { status: 500 }
    );
  }
} 