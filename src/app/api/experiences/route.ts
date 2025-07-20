import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const filter = searchParams.get('filter') || 'All';
    const country = searchParams.get('country') || '';
    const category = searchParams.get('category') || '';
    const featured = searchParams.get('featured') || '';
    
    const skip = (page - 1) * limit;
    
    // Build where clause based on filters
    let whereClause: any = {
      status: 'ACTIVE',
    };
    
    // Apply country filter
    if (country && country !== 'All Countries') {
      whereClause.country = {
        name: {
          contains: country,
          mode: 'insensitive',
        },
      };
    }
    
    // Apply category filter
    if (category && category !== 'All Categories') {
      whereClause.category = {
        contains: category,
        mode: 'insensitive',
      };
    }
    
    // Apply featured filter
    if (featured === 'true') {
      whereClause.isFeatured = true;
    }
    
    // Build orderBy clause
    let orderByClause: any = {};
    if (sortBy === 'price') {
      orderByClause.price = sortOrder;
    } else if (sortBy === 'title') {
      orderByClause.title = sortOrder;
    } else if (sortBy === 'duration') {
      orderByClause.duration = sortOrder;
    } else if (sortBy === 'maxParticipants') {
      orderByClause.maxParticipants = sortOrder;
    } else {
      // Default: featured first, then by creation date
      orderByClause = [
        { isFeatured: 'desc' },
        { createdAt: sortOrder },
      ];
    }
    
    // Get total count for pagination
    const totalCount = await prisma.experience.count({
      where: whereClause,
    });
    
    const experiences = await prisma.experience.findMany({
      where: whereClause,
      select: {
        id: true,
        title: true,
        description: true,
        shortDescription: true,
        price: true,
        duration: true,
        maxParticipants: true,
        category: true,
        language: true,
        isFeatured: true,
        status: true,
        requirements: true,
        includes: true,
        createdAt: true,
        updatedAt: true,
        host: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profilePicture: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        country: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        media: {
          select: {
            id: true,
            url: true,
            type: true,
          },
          where: {
            type: 'IMAGE',
          },
          take: 1,
        },
        packages: {
          select: {
            id: true,
            name: true,
            pricePerPerson: true,
          },
          take: 1,
        },
        reviews: {
          select: {
            rating: true,
          },
        },
      },
      orderBy: orderByClause,
      take: limit,
      skip: skip,
    });

    const formattedExperiences = experiences.map((experience: any) => {
      // Calculate average rating
      const avgRating = experience.reviews && experience.reviews.length > 0
        ? experience.reviews.reduce((sum: number, review: any) => sum + review.rating, 0) / experience.reviews.length
        : 0;
      
      // Get the lowest package price or use experience price
      const lowestPrice = experience.packages && experience.packages.length > 0
        ? Math.min(...experience.packages.map((pkg: any) => pkg.pricePerPerson))
        : experience.price;
      
              return {
          id: experience.id,
          title: experience.title,
          description: experience.shortDescription || experience.description,
          price: lowestPrice,
          duration: experience.duration,
          maxParticipants: experience.maxParticipants,
          category: experience.category,
          language: experience.language,
          isFeatured: experience.isFeatured,
          status: experience.status,
          imageUrl: experience.imageUrl || (experience.media && experience.media[0]?.url),
          locationName: `${experience.location?.name || 'Unknown'}, ${experience.country?.name || 'Unknown'}`,
        host: {
          id: experience.host?.id,
          name: `${experience.host?.firstName || ''} ${experience.host?.lastName || ''}`.trim(),
          profilePicture: experience.host?.profilePicture,
        },
        country: experience.country,
        location: experience.location,
        media: experience.media,
        requirements: experience.requirements,
        includes: experience.includes,
        avgRating,
        reviewCount: experience.reviews ? experience.reviews.length : 0,
        createdAt: experience.createdAt,
        updatedAt: experience.updatedAt,
      };
    });

    const hasMore = skip + limit < totalCount;

    return NextResponse.json({
      experiences: formattedExperiences,
      hasMore,
      totalCount,
      currentPage: page,
      totalPages: Math.ceil(totalCount / limit),
    });
  } catch (error) {
    console.error('Error fetching experiences:', error);
    return NextResponse.json(
      { error: 'Failed to fetch experiences' },
      { status: 500 }
    );
  }
}
