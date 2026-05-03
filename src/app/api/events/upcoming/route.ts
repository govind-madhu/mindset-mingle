import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    console.log('Upcoming events API called');
    
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '6');
    const sortBy = searchParams.get('sortBy') || 'dateTime';
    const sortOrder = searchParams.get('sortOrder') || 'asc';
    const filter = searchParams.get('filter') || '';
    const includePast = searchParams.get('includePast') === 'true';

    console.log('Query params:', { page, limit, sortBy, sortOrder, filter });

    const skip = (page - 1) * limit;

    // Build where clause - search for recent and future events
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    // Check if there are ANY upcoming events (>= 7 days ago)
    const upcomingCount = await prisma.event.count({
      where: {
        dateTime: {
          gte: sevenDaysAgo
        }
      }
    });

    const where: any = {};
    
    // If includePast=true, always return all events.
    // Otherwise keep current behavior: prefer recent/future events.
    if (!includePast && upcomingCount > 0) {
      where.dateTime = {
        gte: sevenDaysAgo
      };
    }
    
    console.log(`Filtering for ${upcomingCount > 0 ? 'Upcoming' : 'All'} events. Count in range: ${upcomingCount}`);
    
    // Only add status filter if we're sure events have ACTIVE status
    // For now, let's be more permissive to see if we have any events at all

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

    console.log('Where clause:', JSON.stringify(where, null, 2));
    console.log('OrderBy clause:', JSON.stringify(orderBy, null, 2));

    // Fetch events with related data + bookings for capacity calculation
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
        },
        bookings: {
          select: {
            status: true,
            participants: true,
          }
        }
      },
      orderBy,
      skip,
      take: limit
    });

    console.log(`Found ${events.length} events`);

    // Get total count for pagination
    const total = await prisma.event.count({ where });
    
    console.log(`Total events in database: ${total}`);

    // If no events found, let's check if there are any events at all
    if (events.length === 0) {
      const allEventsCount = await prisma.event.count();
      console.log(`No upcoming events found. Total events in database: ${allEventsCount}`);
      
      if (allEventsCount === 0) {
        console.log('No events in database at all. Returning empty array.');
        return NextResponse.json({
          events: [],
          hasMore: false,
          total: 0,
          page,
          limit,
        });
      }
    }

    // Transform the data to match the frontend interface
    const transformedEvents = events.map(event => {
      const bookedSpots = (event.bookings || []).reduce((sum: number, b: any) => {
        const st = String(b?.status || '').toUpperCase();
        const countsAgainstCapacity = st === 'PENDING' || st === 'CONFIRMED' || st === 'COMPLETED';
        return sum + (countsAgainstCapacity ? Number(b?.participants || 0) : 0);
      }, 0);
      const maxParticipants = Number(event.maxParticipants || 0);
      const availableSpots = Math.max(0, maxParticipants - bookedSpots);

      return {
        id: event.id,
        title: event.title,
        description: event.description,
        price: event.price,
        locationName: event.location?.name || '',
        imageUrl: event.imageUrl,
        thumbnailUrl: (event as any).thumbnailUrl,
        dateTime: event.dateTime.toISOString(),
        type: event.type,
        maxParticipants: maxParticipants,
        currentParticipants: bookedSpots,
        availableSpots,
        host: event.host ? {
          firstName: event.host.firstName,
          lastName: event.host.lastName
        } : undefined,
        location: event.location ? {
          name: event.location.name
        } : undefined
      };
    });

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
    console.error('Error details:', error);
    
    // Try a simple query to check database connection
    try {
      const simpleCount = await prisma.event.count();
      console.log(`Simple event count (all events): ${simpleCount}`);
    } catch (dbError) {
      console.error('Database connection error:', dbError);
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch upcoming events',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
} 