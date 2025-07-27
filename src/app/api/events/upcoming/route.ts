import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '6');
    const sortBy = searchParams.get('sortBy') || 'dateTime';
    const sortOrder = searchParams.get('sortOrder') || 'asc';
    const filter = searchParams.get('filter') || '';

    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      status: 'ACTIVE',
      dateTime: {
        gte: new Date() // Only upcoming events
      }
    };

    // Apply filters
    if (filter) {
      switch (filter) {
        case 'Today':
          const today = new Date();
          const tomorrow = new Date(today);
          tomorrow.setDate(tomorrow.getDate() + 1);
          where.dateTime = {
            gte: today,
            lt: tomorrow
          };
          break;
        case 'This weekend':
          const now = new Date();
          const weekendStart = new Date(now);
          weekendStart.setDate(now.getDate() + (6 - now.getDay()));
          weekendStart.setHours(0, 0, 0, 0);
          const weekendEnd = new Date(weekendStart);
          weekendEnd.setDate(weekendStart.getDate() + 2);
          weekendEnd.setHours(23, 59, 59, 999);
          where.dateTime = {
            gte: weekendStart,
            lte: weekendEnd
          };
          break;
        case 'Free':
          where.price = 0;
          break;
        case 'Online':
          where.type = 'ONLINE';
          break;
        case 'Music':
          where.type = 'MUSIC';
          break;
        case 'Food & Drink':
          where.type = 'FOOD_DRINK';
          break;
        case 'Charity & Causes':
          where.type = 'CHARITY';
          break;
      }
    }

    // Build orderBy clause
    let orderBy: any = {};
    switch (sortBy) {
      case 'dateTime':
        orderBy.dateTime = sortOrder;
        break;
      case 'price':
        orderBy.price = sortOrder;
        break;
      case 'title':
        orderBy.title = sortOrder;
        break;
      case 'maxParticipants':
        orderBy.maxParticipants = sortOrder;
        break;
      default:
        orderBy.dateTime = 'asc';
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
      orderBy,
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
      status: event.status,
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
    console.error('Error fetching upcoming events:', error);
    return NextResponse.json(
      { error: 'Failed to fetch upcoming events' },
      { status: 500 }
    );
  }
} 