import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const userRole = searchParams.get('userRole');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const type = searchParams.get('type') || '';

    const skip = (page - 1) * limit;

    // Build where clause based on user role
    const where: any = {};

    // Role-based filtering
    if (userRole && userId) {
      if (userRole === 'COUNTRY_HEAD') {
        // Country head can see events in their assigned country
        const country = await prisma.country.findFirst({
          where: { countryHeadId: userId }
        });
        if (country) {
          where.location = {
            countryId: country.id
          };
        }
      } else if (userRole === 'SUBLOCATION_PARTNER') {
        // Sublocation partner can see events in their assigned location
        const location = await prisma.location.findFirst({
          where: { locationHeadId: userId }
        });
        if (location) {
          where.locationId = location.id;
        }
      } else if (userRole === 'HOST') {
        // Host can only see their own events
        where.hostId = userId;
      }
    }

    if (type) {
      where.type = type;
    }

    // Fetch events with complete related data
    const events = await prisma.event.findMany({
      where,
      include: {
        location: {
          include: {
            country: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        host: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        },
        bookings: {
          select: {
            id: true,
            status: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      skip,
      take: limit
    });

    // Get total count for pagination
    const total = await prisma.event.count({ where });

    // Transform the data to match the admin events page interface
    const transformedEvents = events.map(event => ({
      id: event.id,
      title: event.title,
      description: event.description,
      dateTime: event.dateTime.toISOString(),
      locationId: event.locationId,
      hostId: event.hostId,
      price: event.price,
      type: event.type,
      maxParticipants: event.maxParticipants,
      status: event.status,
      agenda: event.agenda || [],
      imageUrl: event.imageUrl,
      host: {
        id: event.host?.id || '',
        name: event.host ? `${event.host.firstName} ${event.host.lastName}` : 'Unknown Host'
      },
      location: {
        id: event.location?.id || '',
        name: event.location?.name || 'Unknown Location'
      },
      country: {
        id: event.location?.country?.id || '',
        name: event.location?.country?.name || 'Unknown Country'
      },
      bookings: event.bookings || [],
      createdAt: event.createdAt.toISOString(),
      updatedAt: event.updatedAt.toISOString()
    }));

    return NextResponse.json({
      events: transformedEvents,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });

  } catch (error) {
    console.error('Error fetching events:', error);
    return NextResponse.json(
      { error: 'Failed to fetch events' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    console.log('Creating event without image:', body);
    
    const {
      title,
      description,
      dateTime,
      price,
      type,
      maxParticipants,
      agenda,
      hostId,
      countryId,
      locationId,
      imageUrl,
      userId,
      userRole
    } = body;

    // Validate required fields
    if (!title || !description || !dateTime || !hostId || !locationId) {
      return NextResponse.json({ 
        error: 'Title, description, dateTime, hostId, and locationId are required' 
      }, { status: 400 });
    }

    // Role-based validation
    if (userRole && userId) {
      if (userRole === 'COUNTRY_HEAD') {
        const country = await prisma.country.findFirst({
          where: { countryHeadId: userId }
        });
        if (!country || country.id !== countryId) {
          return NextResponse.json({ 
            error: 'You can only create events in your assigned country' 
          }, { status: 403 });
        }
      } else if (userRole === 'SUBLOCATION_PARTNER') {
        const location = await prisma.location.findFirst({
          where: { locationHeadId: userId }
        });
        if (!location || location.id !== locationId) {
          return NextResponse.json({ 
            error: 'You can only create events in your assigned location' 
          }, { status: 403 });
        }
      } else if (userRole === 'HOST') {
        if (hostId !== userId) {
          return NextResponse.json({ 
            error: 'You can only create events for yourself' 
          }, { status: 403 });
        }
      }
    }

    // Create event
    const event = await prisma.event.create({
      data: {
        title,
        description,
        dateTime: new Date(dateTime),
        price: price || 0,
        type: type || 'WORKSHOP',
        maxParticipants: maxParticipants || 10,
        agenda: agenda || [],
        hostId,
        locationId,
        imageUrl: imageUrl || null,
        status: 'ACTIVE',
      },
    });

    console.log('✅ Event created successfully:', {
      id: event.id,
      title: event.title,
      price: event.price
    });

    return NextResponse.json({ 
      message: 'Event created successfully', 
      event: {
        id: event.id,
        title: event.title,
        description: event.description,
        price: event.price,
        imageUrl: event.imageUrl,
      }
    });

  } catch (error) {
    console.error('Error creating event:', error);
    return NextResponse.json({ 
      error: 'Failed to create event',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}