import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const experiences = await prisma.experience.findMany({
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
          take: 1,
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
      price: exp.price,
      status: exp.status,
      category: exp.category,
      language: exp.language,
      duration: exp.duration,
      maxParticipants: exp.maxParticipants,
      requirements: exp.requirements,
      isFeatured: exp.isFeatured,
      includes: exp.includes,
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
      rating: exp.reviews.length > 0 
        ? exp.reviews.reduce((acc, review) => acc + review.rating, 0) / exp.reviews.length 
        : 0,
      reviewCount: exp.reviews.length,
      createdAt: exp.createdAt,
      updatedAt: exp.updatedAt,
    }));

    console.log('📋 Returning experiences:', formatted.map(exp => ({
      id: exp.id,
      title: exp.title,
      requirements: exp.requirements,
      includes: exp.includes
    })));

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
      includes: body.includes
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
      hostId,
      countryId,
      locationId,
      imageUrl,
    } = body;

    if (!title || !description || !price || !hostId || !countryId || !locationId) {
      return NextResponse.json({ 
        error: 'Title, description, price, hostId, countryId, and locationId are required' 
      }, { status: 400 });
    }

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
        hostId,
        countryId,
        locationId,
      },
    });

    console.log('✅ Experience created:', {
      id: experience.id,
      title: experience.title,
      requirements: experience.requirements,
      includes: experience.includes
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
      hostId,
      countryId,
      locationId,
      imageUrl,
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
        hostId,
        countryId,
        locationId,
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
