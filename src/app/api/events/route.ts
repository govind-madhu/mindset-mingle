import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { endOfDay, parseISO, startOfDay } from 'date-fns';
import { uploadToGCS, STORAGE_FOLDERS } from '@/lib/storage';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const userRole = searchParams.get('userRole');
    // Optional: a comma-separated list of location IDs for SUBLOCATION_PARTNER scoping
    const locationIdsParam = searchParams.get('locationIds');
    const locationIds = locationIdsParam
      ? locationIdsParam.split(',').map((s) => s.trim()).filter(Boolean)
      : [];
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const type = searchParams.get('type') || '';
    const search = (searchParams.get('search') || searchParams.get('q') || '').trim();
    const freeOnlyRaw = searchParams.get('freeOnly');
    const freeOnly =
      freeOnlyRaw === '1' ||
      freeOnlyRaw === 'true' ||
      String(freeOnlyRaw || '').toLowerCase() === 'yes';
    const minPriceRaw = searchParams.get('minPrice');
    const maxPriceRaw = searchParams.get('maxPrice');
    const minPrice = minPriceRaw != null && minPriceRaw !== '' ? Number(minPriceRaw) : NaN;
    const maxPrice = maxPriceRaw != null && maxPriceRaw !== '' ? Number(maxPriceRaw) : NaN;
    const dateFromStr = (searchParams.get('dateFrom') || '').trim();
    const dateToStr = (searchParams.get('dateTo') || '').trim();

    const skip = (page - 1) * limit;
    const isScopedUser = Boolean(userRole && userId);

    // Build where clause based on user role
    const where: any = {};

    // Public marketing list: only active events
    if (!isScopedUser) {
      where.status = 'ACTIVE';
    }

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
        // Sublocation partner can see events in their assigned locations
        if (locationIds.length > 0) {
          where.locationId = { in: locationIds };
        } else {
          // Fallback to single location via locationHeadId
          const location = await prisma.location.findFirst({
            where: { locationHeadId: userId }
          });
          if (location) {
            where.locationId = location.id;
          }
        }
      } else if (userRole === 'HOST') {
        // Host can only see their own events
        where.hostId = userId;
      }
    }

    // Match single or comma-separated types (e.g. "Music, Workshop")
    if (type && type.trim()) {
      const t = type.trim();
      where.OR = [
        { type: { equals: t, mode: 'insensitive' } },
        { type: { startsWith: `${t},`, mode: 'insensitive' } },
        { type: { startsWith: `${t}, `, mode: 'insensitive' } },
        { type: { endsWith: `,${t}`, mode: 'insensitive' } },
        { type: { endsWith: `, ${t}`, mode: 'insensitive' } },
        { type: { contains: `, ${t},`, mode: 'insensitive' } },
        { type: { contains: `,${t},`, mode: 'insensitive' } },
      ];
    }

    if (search) {
      const prevAnd = Array.isArray(where.AND) ? where.AND : [];
      where.AND = [
        ...prevAnd,
        {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
            { venue: { contains: search, mode: 'insensitive' } },
            { location: { name: { contains: search, mode: 'insensitive' } } },
          ],
        },
      ];
    }

    if (freeOnly) {
      where.price = 0;
    } else {
      const priceClause: { gte?: number; lte?: number } = {};
      if (Number.isFinite(minPrice) && minPrice > 0) priceClause.gte = minPrice;
      if (Number.isFinite(maxPrice) && maxPrice >= 0) priceClause.lte = maxPrice;
      if (Object.keys(priceClause).length > 0) {
        where.price = priceClause;
      }
    }

    if (dateFromStr || dateToStr) {
      const range: { gte?: Date; lte?: Date } = {};
      if (dateFromStr) {
        try {
          range.gte = startOfDay(parseISO(dateFromStr));
        } catch {
          /* ignore invalid */
        }
      }
      if (dateToStr) {
        try {
          range.lte = endOfDay(parseISO(dateToStr));
        } catch {
          /* ignore invalid */
        }
      }
      if (range.gte || range.lte) {
        where.dateTime = range;
      }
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
            status: true,
            participants: true,
          }
        },
        media: {
          select: { id: true, url: true, type: true, eventId: true }
        }
      },
      orderBy: isScopedUser
        ? { createdAt: 'desc' }
        : { dateTime: 'asc' },
      skip,
      take: limit
    });

    // Get total count for pagination
    const total = await prisma.event.count({ where });

    // Transform the data to match the admin events page interface
    const transformedEvents = events.map(event => {
      const hasDateRanges = Array.isArray((event as any)["dateRanges"]) && (event as any)["dateRanges"].length > 0;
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
        dateTime: hasDateRanges ? null : event.dateTime.toISOString(),
        dateRanges: typeof (event as any)["dateRanges"] !== "undefined" ? (event as any)["dateRanges"] : null,
        locationId: event.locationId,
        hostId: event.hostId,
        price: event.price,
        type: event.type,
        status: event.status,
        venue: event.venue,
        duration: event.duration,
        maxParticipants: maxParticipants,
        bookedSpots,
        availableSpots,
        ageLimit: event.ageLimit,
        agenda: event.agenda || [],
        includes: event.includes || [],
        locationLink: event.locationLink || [],
        thumbnailUrl: Array.isArray((event as any).media) && (event as any).media.length > 0
          ? (event as any).media[0].url
          : (event as any).thumbnailUrl || null,
        imageUrl: event.imageUrl,
        images: Array.isArray((event as any).media) ? (event as any).media.map((m: any) => m.url) : [],
        gallery: Array.isArray((event as any).media)
          ? (event as any).media.map((m: any) => ({ id: m.id, url: m.url }))
          : [],
        isDeactivated: (event as any).isDeactivated || false,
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
        updatedAt: event.updatedAt.toISOString(),
        createdById: (event as any).createdById ?? null,
        updatedById: (event as any).updatedById ?? null,
      };
    });

    const totalPages = Math.max(1, Math.ceil(total / limit));
    const hasNext = page < totalPages;

    return NextResponse.json({
      events: transformedEvents,
      hasMore: hasNext,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext,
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
    const contentType = request.headers.get('content-type') || '';

    // Normalized inputs
    let title: string;
    let description: string;
    let dateTime: string | null = null;
    let dateRanges: any[] | null = null;
    let price: number | null = null;
    let type: string | null = null;
    let maxParticipants: number | null = null;
    let agenda: any[] | null = null;
    let hostId: string;
    let countryId: string | null = null;
    let locationId: string;
    let imageUrl: string | null = null;
    let thumbnailUrl: string | null = null;
    let userId: string | null = null;
    let userRole: string | null = null;
    let venue: string | null = null;
    let duration: string | null = null;
    let ageLimit: number | null = null;
    let includes: any[] | null = null;
    let locationLink: string | null = null;
    let paymentMethod: string = 'BOTH';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      title = String(formData.get('title') || '');
      description = String(formData.get('description') || '');
      dateTime = (formData.get('dateTime') as string) || null;
      try {
        const dr = formData.get('dateRanges') as string | null;
        dateRanges = dr ? JSON.parse(dr) : null;
      } catch { dateRanges = null; }
      price = formData.get('price') ? Number(formData.get('price')) : null;
      type = (formData.get('type') as string) || null;
      maxParticipants = formData.get('maxParticipants') ? Number(formData.get('maxParticipants')) : null;
      try {
        const ag = formData.get('agenda') as string | null;
        agenda = ag ? JSON.parse(ag) : null;
      } catch { agenda = null; }
      hostId = String(formData.get('hostId') || '');
      countryId = (formData.get('countryId') as string) || null;
      locationId = String(formData.get('locationId') || '');
      userId = (formData.get('userId') as string) || null;
      userRole = (formData.get('userRole') as string) || null;
      venue = (formData.get('venue') as string) || null;
      duration = (formData.get('duration') as string) || null;
      ageLimit = formData.get('ageLimit') ? Number(formData.get('ageLimit')) : null;
      paymentMethod = (formData.get('paymentMethod') as string) || 'BOTH';
      try {
        const inc = formData.get('includes') as string | null;
        includes = inc ? JSON.parse(inc) : null;
      } catch { includes = null; }
      locationLink = (formData.get('locationLink') as string) || null;

      // Thumbnail handling: prefer 'thumbnail', fallback to 'image', then provided URL
      const thumbnailFile = (formData.get('thumbnail') as File) || (formData.get('image') as File);
      if (thumbnailFile && thumbnailFile instanceof File && thumbnailFile.size > 0) {
        try {
          thumbnailUrl = await uploadToGCS(thumbnailFile, STORAGE_FOLDERS.EVENTS);
        } catch (e) {
          console.error('GCS thumbnail upload failed (events multipart):', e);
        }
      }
      if (!thumbnailUrl) {
        const providedThumb = (formData.get('thumbnailUrl') as string) || '';
        thumbnailUrl = providedThumb || null;
      }
      // Legacy imageUrl support (kept for backward compatibility)
      const legacyImageFile = formData.get('image');
      if (legacyImageFile && legacyImageFile instanceof File && legacyImageFile.size > 0) {
        try {
          imageUrl = await uploadToGCS(legacyImageFile, STORAGE_FOLDERS.EVENTS);
        } catch (e) {
          console.error('GCS image upload failed (events legacy image):', e);
        }
      }
      if (!imageUrl) {
        const provided = (formData.get('imageUrl') as string) || '';
        imageUrl = provided || null;
      }
      // Collect gallery files (may be empty)
      const galleryFiles = (formData.getAll('gallery') as File[]).filter((f) => f && f instanceof File && f.size > 0);
    } else {
      const body = await request.json();
      console.log('Creating event (API):', body);
      ({
        title,
        description,
        dateTime,
        dateRanges,
        price,
        locationLink,
        type,
        maxParticipants,
        agenda,
        hostId,
        countryId,
        locationId,
        imageUrl,
        thumbnailUrl,
        userId,
        userRole,
        venue,
        duration,
        ageLimit,
        includes
      } = body);
      paymentMethod = body.paymentMethod || 'BOTH';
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

    // Prepare event data
    const eventData: any = {
      title,
      description,
      price: price || 0,
      type: type || 'WORKSHOP',
      maxParticipants: maxParticipants || 10,
      agenda: agenda || [],
      hostId,
      locationId,
      imageUrl: imageUrl || null,
      thumbnailUrl: thumbnailUrl || null,
      createdById: userId || null,
      status: 'ACTIVE',
      venue: venue || null,
      locationLink: locationLink || null,
      duration: duration || null,
      ageLimit: ageLimit || null,
      includes: Array.isArray(includes) ? includes : (typeof includes === 'string' && includes ? [includes] : []),
      paymentMethod: paymentMethod || 'BOTH',
    };
    // Add date fields
    if (dateRanges && Array.isArray(dateRanges) && dateRanges.length > 0) {
      eventData.dateRanges = dateRanges;
      // Optionally set dateTime to first start for legacy
      if (!dateTime && dateRanges[0]?.start) {
        eventData.dateTime = new Date(dateRanges[0].start);
      } else if (!dateTime && typeof dateRanges[0] === 'string') {
        eventData.dateTime = new Date(dateRanges[0]);
      } else if (dateTime) {
        eventData.dateTime = new Date(dateTime);
      }
    } else if (dateTime) {
      eventData.dateTime = new Date(dateTime);
    }

    const event = await prisma.event.create({ data: eventData });

    // If multipart with gallery files present, upload and create Media entries
    if (contentType.includes('multipart/form-data')) {
      try {
        const formData = await request.formData();
        const galleryFiles = (formData.getAll('gallery') as File[]).filter((f) => f && f instanceof File && f.size > 0);
        if (galleryFiles.length > 0) {
          for (const file of galleryFiles) {
            try {
              const secureUrl = await uploadToGCS(file, STORAGE_FOLDERS.EVENTS);
              await prisma.media.create({ data: { url: secureUrl, type: 'IMAGE', eventId: event.id } });
            } catch (e) {
              console.error('GCS gallery upload failed (events multipart):', e);
            }
          }
        }
      } catch (e) {
        console.error('Failed handling gallery files (events multipart):', e);
      }
    }

    console.log('✅ Event created successfully:', {
      id: event.id,
      title: event.title,
      price: event.price,
      dateTime: event.dateTime,
      dateRanges: (event as any).dateRanges || null
    });

    return NextResponse.json({ 
      message: 'Event created successfully', 
      event: {
        id: event.id,
        title: event.title,
        description: event.description,
        price: event.price,
        imageUrl: event.imageUrl,
        thumbnailUrl: (event as any).thumbnailUrl,
        venue: event.venue,
        duration: event.duration,
        locationLink: event.locationLink,
        ageLimit: event.ageLimit,
        dateTime: event.dateTime,
        dateRanges: typeof (event as any)["dateRanges"] !== "undefined" ? (event as any)["dateRanges"] : null,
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
