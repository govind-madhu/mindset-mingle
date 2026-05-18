import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from 'next-auth';
import { requireAuth } from '@/lib/apiAuth';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

// GET /api/admin/events - Get all events with filtering and pagination
export async function GET(request: NextRequest) {
  try {
    // Require authentication
    const authResult = await requireAuth(request, ['ADMIN', 'SUPER_ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST']);
    if (authResult.error) return authResult.error;
    
    // Check authentication
    const session = await getServerSession();
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user from database - INCLUDE ROLE RELATION
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: {
        role: true,
      },
    });

    if (!user || !user.role || !['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'].includes(user.role.name)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const type = searchParams.get('type') || '';

    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { host: { firstName: { contains: search, mode: 'insensitive' } } },
        { host: { lastName: { contains: search, mode: 'insensitive' } } },
        { location: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    if (status && status !== 'ALL') {
      where.status = status;
    }

    if (type && type !== 'ALL') {
      where.type = type;
    }

    // Role-based filtering
    if (user.role!.name === 'COUNTRY_HEAD') {
      where.location = {
        country: {
          countryHeadId: user.id,
        },
      };
    } else if (user.role!.name === 'SUBLOCATION_PARTNER') {
      where.location = {
        locationHeadId: user.id,
      };
    } else if (user.role!.name === 'HOST') {
      where.hostId = user.id;
    }

    // Get events with pagination
    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        include: {
          host: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          location: {
            select: {
              id: true,
              name: true,
              country: {
                select: {
                  name: true,
                },
              },
            },
          },
          bookings: {
            select: {
              id: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      prisma.event.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({
      events,
      total,
      totalPages,
      currentPage: page,
    });
  } catch (error) {
    console.error('Error fetching events:', error);
    return NextResponse.json(
      { error: 'Failed to fetch events' },
      { status: 500 }
    );
  }
}

// POST /api/admin/events - Create a new event
export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession();
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user from database - INCLUDE ROLE RELATION
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: {
        role: true,
      },
    });

    if (!user || !user.role || !['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'].includes(user.role.name)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const {
      title,
      description,
      dateTime,
      dateRanges,
      locationId,
      hostId,
      price,
      type,
      maxParticipants,
      status = 'ACTIVE',
      agenda = [],
      imageUrl,
    } = body;

    // Validate required fields
    if (!title || !description || (!dateTime && !dateRanges) || !locationId || !hostId || !price || !type || !maxParticipants) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Verify location exists
    const location = await prisma.location.findUnique({
      where: { id: locationId },
      include: {
        country: true,
      },
    });

    if (!location) {
      return NextResponse.json(
        { error: 'Location not found' },
        { status: 400 }
      );
    }

    // Verify host exists and has HOST role
    const host = await prisma.user.findUnique({
      where: { id: hostId },
      include: {
        role: true,
      },
    });

    if (!host || !host.role || host.role.name !== 'HOST') {
      return NextResponse.json(
        { error: 'Invalid host' },
        { status: 400 }
      );
    }

    // Role-based validation
    if (user.role!.name === 'COUNTRY_HEAD') {
      if (location.country.countryHeadId !== user.id) {
        return NextResponse.json(
          { error: 'You can only create events in your assigned country' },
          { status: 403 }
        );
      }
    } else if (user.role!.name === 'SUBLOCATION_PARTNER') {
      if (location.locationHeadId !== user.id) {
        return NextResponse.json(
          { error: 'You can only create events in your assigned sublocation' },
          { status: 403 }
        );
      }
    } else if (user.role!.name === 'HOST') {
      if (hostId !== user.id) {
        return NextResponse.json(
          { error: 'You can only create events for yourself' },
          { status: 403 }
        );
      }
    }

    // Create event
    const event = await prisma.event.create({
      data: {
        title,
        description,
        dateTime: dateTime ? new Date(dateTime) : new Date(dateRanges[0]?.start || dateRanges[0]),
        ...(Array.isArray(dateRanges) && dateRanges.length > 0 ? { dateRanges } : {}),
        locationId,
        hostId,
        price: parseFloat(price),
        type,
        maxParticipants: parseInt(maxParticipants),
        status,
        agenda,
        imageUrl,
      },
      include: {
        host: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
            country: {
              select: {
                name: true,
              },
            },
          },
        },
        bookings: {
          select: {
            id: true,
          },
        },
      },
    });

    return NextResponse.json({
      message: 'Event created successfully',
      event,
    });
  } catch (error) {
    console.error('Error creating event:', error);
    return NextResponse.json(
      { error: 'Failed to create event' },
      { status: 500 }
    );
  }
}
