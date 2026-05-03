import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const userRole = searchParams.get('userRole');
    const view = searchParams.get('view');
    const pageParam = searchParams.get('page');
    const limitParam = searchParams.get('limit');
    const shouldPaginate = Boolean(pageParam || limitParam);
    const page = Math.max(parseInt(pageParam || '1', 10), 1);
    const limit = Math.max(parseInt(limitParam || '10', 10), 1);

    if (view === 'public') {
      const publicExperiences = await prisma.experience.findMany({
        where: {
          status: 'ACTIVE',
          isDeactivated: false,
        },
        select: {
          id: true,
          title: true,
          description: true,
          shortDescription: true,
          price: true,
          duration: true,
          isFeatured: true,
          location: {
            select: {
              name: true,
            },
          },
          country: {
            select: {
              name: true,
            },
          },
          media: {
            select: {
              url: true,
            },
            where: {
              type: 'IMAGE',
            },
            take: 1,
          },
          reviews: {
            select: {
              rating: true,
            },
          },
        },
        orderBy: [
          { isFeatured: 'desc' },
          { createdAt: 'desc' },
        ],
      });

      return NextResponse.json({
        experiences: publicExperiences.map((exp) => ({
          id: exp.id,
          title: exp.title,
          description: exp.shortDescription || exp.description,
          price: exp.price,
          locationName: exp.location?.name || '',
          image: exp.media?.[0]?.url || '',
          avgRating: exp.reviews.length > 0
            ? exp.reviews.reduce((acc, review) => acc + review.rating, 0) / exp.reviews.length
            : 0,
          duration: exp.duration || 'Flexible',
          isFeatured: exp.isFeatured,
          country: exp.country ? { name: exp.country.name } : undefined,
        })),
        total: publicExperiences.length,
      });
    }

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
        }
      } else if (userRole === 'SUBLOCATION_PARTNER') {
        // SUBLOCATION_PARTNER can only see experiences in their location
        const location = await prisma.location.findFirst({
          where: { locationHeadId: userId },
          select: { id: true }
        });
        if (location) {
          whereClause.locationId = location.id;
        }
      } else if (userRole === 'HOST') {
        // HOST can only see their own experiences
        whereClause.hostId = userId;
      }
    }
    // If no userId/userRole provided (home page), show all experiences

    const total = await prisma.experience.count({
      where: whereClause,
    });

    const experiences = await prisma.experience.findMany({
      where: whereClause,
      include: {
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
            url: true,
          },
          where: {
            type: 'IMAGE',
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
      ...(shouldPaginate
        ? {
            skip: (page - 1) * limit,
            take: limit,
          }
        : {}),
    });

    const formatted = experiences.map(exp => ({
      id: exp.id,
      title: exp.title,
      description: exp.description,
      shortDescription: exp.shortDescription,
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
      image: exp.media?.[0]?.url || '',
      // Exclude thumbnail entries (prefixed with /uploads/thumb_) from additional images
      images: exp.media?.filter(m => !m.url.startsWith('/uploads/thumb_')).map(m => m.url) || [],
      rating: exp.reviews.length > 0
        ? exp.reviews.reduce((acc, review) => acc + review.rating, 0) / exp.reviews.length
        : 0,
      reviewCount: exp.reviews.length,
      createdAt: exp.createdAt,
      updatedAt: exp.updatedAt,
    }));

    return NextResponse.json({
      experiences: formatted,
      total,
      page: shouldPaginate ? page : 1,
      limit: shouldPaginate ? limit : formatted.length,
      totalPages: shouldPaginate ? Math.max(Math.ceil(total / limit), 1) : 1,
    });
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
