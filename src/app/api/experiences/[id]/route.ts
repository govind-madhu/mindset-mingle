import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const experience = await prisma.experience.findUnique({
      where: { id },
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
            bio: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
        country: {
          select: {
            id: true,
            name: true,
            code: true,
            description: true,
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
        },
        packages: {
          select: {
            id: true,
            name: true,
            duration: true,
            pricePerPerson: true,
            maxParticipants: true,
            inclusions: true,
            description: true,
            highlights: true,
          },
        },
        reviews: {
          select: {
            id: true,
            rating: true,
            comment: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                profilePicture: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
        availability: {
          select: {
            id: true,
            day: true,
            startTime: true,
            endTime: true,
            slotsAvailable: true,
            blackoutDates: true,
          },
        },
      },
    });

    if (!experience) {
      return NextResponse.json(
        { error: 'Experience not found' },
        { status: 404 }
      );
    }

    // Calculate average rating
    const avgRating = experience.reviews && experience.reviews.length > 0
      ? experience.reviews.reduce((sum: number, review: any) => sum + review.rating, 0) / experience.reviews.length
      : 0;

    // Get the lowest package price or use experience price
    const lowestPrice = experience.packages && experience.packages.length > 0
      ? Math.min(...experience.packages.map((pkg: any) => pkg.pricePerPerson))
      : experience.price;

    const formattedExperience = {
      id: experience.id,
      title: experience.title,
      description: experience.description,
      shortDescription: experience.shortDescription,
      price: lowestPrice,
      duration: experience.duration,
      maxParticipants: experience.maxParticipants,
      category: experience.category,
      language: experience.language,
      isFeatured: experience.isFeatured,
      status: experience.status,
      imageUrl: (experience as any).imageUrl || (experience.media && experience.media[0]?.url),
      locationName: `${experience.location?.name || 'Unknown'}, ${experience.country?.name || 'Unknown'}`,
      host: {
        id: experience.host?.id,
        name: `${experience.host?.firstName || ''} ${experience.host?.lastName || ''}`.trim(),
        profilePicture: experience.host?.profilePicture,
        bio: experience.host?.bio,
      },
      country: experience.country,
      location: experience.location,
      media: experience.media,
      requirements: experience.requirements,
      includes: experience.includes,
      packages: experience.packages,
      availability: experience.availability,
      reviews: experience.reviews,
      avgRating,
      reviewCount: experience.reviews ? experience.reviews.length : 0,
      createdAt: experience.createdAt,
      updatedAt: experience.updatedAt,
    };

    return NextResponse.json(formattedExperience);
  } catch (error) {
    console.error('Error fetching experience:', error);
    return NextResponse.json(
      { error: 'Failed to fetch experience' },
      { status: 500 }
    );
  }
}
