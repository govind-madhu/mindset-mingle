import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const userRole = searchParams.get('userRole');

    // Build where clause based on user role
    let whereClause: any = {};

    // Only apply role-based filtering if userId and userRole are provided (admin pages)
    if (userId && userRole) {
      if (userRole === 'COUNTRY_HEAD') {
        // COUNTRY_HEAD can only see experiences in their country
        const country = await prisma.country.findFirst({
          where: { countryHeadId: userId },
          select: { id: true }
        });
        if (country) {
          whereClause.countryId = country.id;
        } else {
          console.warn(`[experiences] COUNTRY_HEAD ${userId} has no assigned country`);
          // Return empty results if no country found
          whereClause.id = '__no_match__';
        }
      } else if (userRole === 'SUBLOCATION_PARTNER') {
        // SUBLOCATION_PARTNER can only see experiences in their location
        const location = await prisma.location.findFirst({
          where: { locationHeadId: userId },
          select: { id: true }
        });
        if (location) {
          whereClause.locationId = location.id;
          console.log(`[experiences] SUBLOCATION_PARTNER ${userId} assigned to location ${location.id}`);
        } else {
          console.warn(`[experiences] SUBLOCATION_PARTNER ${userId} has no assigned location`);
          // Return empty results if no location found
          whereClause.id = '__no_match__';
        }
      } else if (userRole === 'HOST') {
        // HOST can only see their own experiences
        whereClause.hostId = userId;
      }
    }
    // If no userId/userRole provided (home page), show all experiences

    const experiences = await prisma.experience.findMany({
      where: whereClause,
      select: {
        id: true,
        title: true,
        description: true,
        shortDescription: true,
        venueLink: true,
        price: true,
        status: true,
        isDeactivated: true,
        countryId: true,
        locationId: true,
        hostId: true,
        isFeatured: true,
        imageUrl: true,
        language: true,
        duration: true,
        maxParticipants: true,
        requirements: true,
        highlights: true,
        includes: true,
        paymentMethod: true,
        category: true,
        thumbnailUrl: true,
        createdById: true,
        updatedById: true,
        createdAt: true,
        updatedAt: true,
        host: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        country: {
          select: {
            id: true,
            name: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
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
            rating: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const formatted = experiences.map(exp => ({
      id: exp.id,
      title: exp.title,
      description: exp.description,
      shortDescription: exp.shortDescription,
      venueLink: exp.venueLink,
      price: exp.price,
      status: exp.status,
      category: exp.category,
      language: exp.language,
      duration: exp.duration,
      maxParticipants: exp.maxParticipants,
      requirements: exp.requirements,
      highlights: exp.highlights,
      isFeatured: exp.isFeatured,
      includes: exp.includes,
      isDeactivated: exp.isDeactivated,
      paymentMethod: exp.paymentMethod,
      createdById: (exp as any).createdById ?? null,
      updatedById: (exp as any).updatedById ?? null,
      // Provide safe defaults since these fields are not defined on Experience model
      notIncluded: [],
      experienceDate: null,
      host: {
        id: exp.host.id,
        name: `${exp.host.firstName} ${exp.host.lastName}`,
      },
      country: {
        id: exp.country.id,
        name: exp.country.name,
      },
      location: {
        id: exp.location.id,
        name: exp.location.name,
      },
      image: (() => {
        const thumbnailUrl = exp.media?.find(m => m.type === 'THUMBNAIL')?.url || exp.media?.[0]?.url || exp.thumbnailUrl || exp.imageUrl || '';
        console.log(`[Experience ${exp.id}] Image URL:`, thumbnailUrl, 'Media count:', exp.media?.length, 'imageUrl:', exp.imageUrl, 'thumbnailUrl:', exp.thumbnailUrl);
        return thumbnailUrl;
      })(),
      // Get only IMAGE type media for the images array (with id and url for deletion)
      images: exp.media?.filter(m => m.type === 'IMAGE').map(m => ({ id: m.id, url: m.url })) || [],
      rating: exp.reviews.length > 0
        ? exp.reviews.reduce((acc, review) => acc + review.rating, 0) / exp.reviews.length
        : 0,
      reviewCount: exp.reviews.length,
      createdAt: exp.createdAt,
      updatedAt: exp.updatedAt,
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    console.error('Error fetching experiences:', error);
    return NextResponse.json({ error: 'Failed to fetch experiences' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log('🔍 Creating experience with data:', {
      title: body.title,
      requirements: body.requirements,
      includes: body.includes,
    });

    const {
      title,
      description,
      shortDescription,
      venueLink,
      price,
      category,
      language,
      duration,
      maxParticipants,
      requirements,
      includes,
      notIncluded, // accepted but ignored (not in schema)
      hostId,
      countryId,
      locationId,
      imageUrl,
      experienceDate, // accepted but ignored (not in schema)
      userId, // Add user context for role validation
      userRole, // Add user context for role validation
      status,
      isDeactivated,
      highlights,
    } = body;

    if (!title || !description || !price || !hostId || !countryId || !locationId) {
      return NextResponse.json({
        error: 'Title, description, price, hostId, countryId, and locationId are required'
      }, { status: 400 });
    }

    // Role-based validation
    // if (userRole && userId) {
    //   if (userRole === 'COUNTRY_HEAD') {
    //     const country = await prisma.country.findFirst({
    //       where: { countryHeadId: userId }
    //     });
    //     if (!country || country.id !== countryId) {
    //       return NextResponse.json({ 
    //         error: 'You can only create experiences in your assigned country' 
    //       }, { status: 403 });
    //     }
    //   } else if (userRole === 'SUBLOCATION_PARTNER') {
    //     const location = await prisma.location.findFirst({
    //       where: { locationHeadId: userId }
    //     });
    //     if (!location || location.id !== locationId) {
    //       return NextResponse.json({ 
    //         error: 'You can only create experiences in your assigned location' 
    //       }, { status: 403 });
    //     }
    //   } else if (userRole === 'HOST') {
    //     if (hostId !== userId) {
    //       return NextResponse.json({ 
    //         error: 'You can only create experiences for yourself' 
    //       }, { status: 403 });
    //     }
    //   }
    // }

    // Create experience
    const experience = await prisma.experience.create({
      data: {
        title,
        description,
        shortDescription: shortDescription || description.substring(0, 100),
        venueLink: venueLink || null,
        price: parseFloat(price),
        category: category || 'General',
        language: language || 'English',
        duration: duration || '2 hours',
        maxParticipants: maxParticipants || 10,
        requirements: requirements || [],
        includes: includes || [],
        highlights: highlights || [],
        paymentMethod: body.paymentMethod || 'BOTH',
        hostId,
        countryId,
        locationId,
        createdById: userId || null,
        status: status || 'ACTIVE',
        isDeactivated: isDeactivated || false,
      },
    });

    // Create media record if imageUrl is provided
    if (imageUrl) {
      await prisma.media.create({
        data: {
          url: imageUrl,
          type: 'IMAGE',
          experienceId: experience.id,
        },
      });
    }

    return NextResponse.json({
      message: 'Experience created successfully',
      experience: {
        id: experience.id,
        title: experience.title,
        description: experience.description,
        price: experience.price,
      }
    });
  } catch (error) {
    console.error('Error creating experience:', error);
    return NextResponse.json({ error: 'Failed to create experience' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const {
      id,
      title,
      description,
      shortDescription,
      venueLink,
      price,
      category,
      language,
      duration,
      maxParticipants,
      requirements,
      includes,
      notIncluded, // Add notIncluded field
      hostId,
      countryId,
      locationId,
      imageUrl,
      experienceDate,
      userId,
      status,
      isDeactivated,
      highlights,
    } = body;

    if (!id || !title || !description || !price || !hostId || !countryId || !locationId) {
      return NextResponse.json({
        error: 'ID, title, description, price, hostId, countryId, and locationId are required'
      }, { status: 400 });
    }

    // Update experience
    const experience = await prisma.experience.update({
      where: { id },
      data: {
        title,
        description,
        shortDescription: shortDescription || description.substring(0, 100),
        venueLink: venueLink || null,
        price: parseFloat(price),
        category: category || 'General',
        language: language || 'English',
        duration: duration || '2 hours',
        maxParticipants: maxParticipants || 10,
        requirements: requirements || [],
        includes: includes || [],
        highlights: highlights || [],
        paymentMethod: body.paymentMethod || 'BOTH',
        hostId,
        countryId,
        locationId,
        createdById: userId || null,
        updatedById: userId || null,
        status: status || undefined,
        isDeactivated: isDeactivated !== undefined ? isDeactivated : undefined,
      },
    });

    // Update or create media record if imageUrl is provided
    if (imageUrl) {
      const existingMedia = await prisma.media.findFirst({
        where: { experienceId: id }
      });

      if (existingMedia) {
        await prisma.media.update({
          where: { id: existingMedia.id },
          data: { url: imageUrl, type: 'IMAGE' },
        });
      } else {
        await prisma.media.create({
          data: {
            url: imageUrl,
            type: 'IMAGE',
            experienceId: id,
          },
        });
      }
    }

    return NextResponse.json({
      message: 'Experience updated successfully',
      experience: {
        id: experience.id,
        title: experience.title,
        description: experience.description,
        price: experience.price,
      }
    });
  } catch (error) {
    console.error('Error updating experience:', error);
    return NextResponse.json({ error: 'Failed to update experience' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Experience ID is required' }, { status: 400 });
    }

    // Delete associated media first
    await prisma.media.deleteMany({
      where: { experienceId: id }
    });

    // Delete the experience
    await prisma.experience.delete({
      where: { id }
    });

    return NextResponse.json({ message: 'Experience deleted successfully' });
  } catch (error) {
    console.error('Error deleting experience:', error);
    return NextResponse.json({ error: 'Failed to delete experience' }, { status: 500 });
  }
}