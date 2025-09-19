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
        notIncluded: true,
        highlights: true, // Add notIncluded field
        experienceDate: true, // Add experienceDate field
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
            notIncluded: true,
            schedule: true,
            description: true,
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
      highlights: experience.highlights, // Add highlights field
      imageUrl: experience.media && experience.media[0]?.url,
      images: experience.media?.map(m => m.url) || [], // Add all images array
      experienceDate: experience.experienceDate, // Add experienceDate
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
      notIncluded: experience.notIncluded, // Add notIncluded field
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

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  try {
    const body = await req.json();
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
      notIncluded, // Add notIncluded field
      hostId,
      countryId,
      locationId,
      imageUrl,
      experienceDate, // Add experienceDate field
    } = body;

    if (!title || !description || !price || !hostId || !countryId || !locationId) {
      return NextResponse.json({ 
        error: 'Title, description, price, hostId, countryId, and locationId are required' 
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
        notIncluded: notIncluded || [], // Add notIncluded field
        hostId,
        countryId,
        locationId,
        experienceDate: experienceDate ? new Date(experienceDate) : null, // Add experienceDate handling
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

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  try {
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