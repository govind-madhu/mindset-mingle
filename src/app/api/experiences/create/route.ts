import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

export const dynamic = "force-dynamic";
export const runtime = 'nodejs';

const prisma = new PrismaClient();

interface ImageMetadata {
  url: string;
  type: 'IMAGE' | 'THUMBNAIL';
}

/**
 * POST - Create a new experience with pre-uploaded images
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      title,
      description,
      shortDescription,
      price,
      category,
      language,
      duration,
      maxParticipants,
      hostId,
      countryId,
      locationId,
      userId,
      userRole,
      status,
      isDeactivated,
      includes,
      highlights,
      paymentMethod,
      images, // Array of { url, type }
    } = body;

    // Validation
    if (!title || !description || !price || !hostId || !countryId) {
      return NextResponse.json({
        error: 'Missing required fields'
      }, { status: 400 });
    }

    // Create experience with media
    const experience = await prisma.experience.create({
      data: {
        title,
        description,
        shortDescription: shortDescription || null,
        price: parseFloat(price),
        category: Array.isArray(category) ? category : [],
        language: language || null,
        duration: duration || null,
        maxParticipants: parseInt(maxParticipants) || 10,
        includes: Array.isArray(includes) ? includes : [],
        highlights: Array.isArray(highlights) ? highlights : [],
        hostId,
        countryId,
        locationId: locationId || null,
        status: status || 'ACTIVE',
        isDeactivated: isDeactivated || false,
        paymentMethod: paymentMethod || null,
        imageUrl: null, // Deprecated field
        // Create media records
        media: images && images.length > 0 ? {
          create: images.map((img: ImageMetadata) => ({
            url: img.url,
            type: img.type,
          }))
        } : undefined,
      },
      include: {
        host: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImageUrl: true,
          }
        },
        country: true,
        location: true,
        media: true,
      }
    });

    return NextResponse.json({
      message: 'Experience created successfully',
      experience
    });
  } catch (error) {
    console.error('[Experience Create] Error:', error);
    return NextResponse.json({
      error: 'Failed to create experience',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

/**
 * PUT - Update an experience with pre-uploaded images
 */
export async function PUT(request: NextRequest) {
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
      hostId,
      countryId,
      locationId,
      status,
      isDeactivated,
      includes,
      highlights,
      paymentMethod,
      newImages, // Array of { url, type } - new images to add
      deleteMediaIds, // Array of media IDs to delete
    } = body;

    if (!id) {
      return NextResponse.json({
        error: 'Experience ID is required'
      }, { status: 400 });
    }

    // Prepare update operations
    const updateData: any = {
      title,
      description,
      shortDescription: shortDescription || null,
      price: parseFloat(price),
      category: Array.isArray(category) ? category : [],
      language: language || null,
      duration: duration || null,
      maxParticipants: parseInt(maxParticipants) || 10,
      includes: Array.isArray(includes) ? includes : [],
      highlights: Array.isArray(highlights) ? highlights : [],
      hostId,
      countryId,
      locationId: locationId || null,
      status: status || 'ACTIVE',
      isDeactivated: isDeactivated || false,
      paymentMethod: paymentMethod || null,
    };

    // Handle media updates
    if (deleteMediaIds && deleteMediaIds.length > 0) {
      updateData.media = {
        deleteMany: {
          id: { in: deleteMediaIds }
        }
      };
    }

    if (newImages && newImages.length > 0) {
      updateData.media = {
        ...updateData.media,
        create: newImages.map((img: ImageMetadata) => ({
          url: img.url,
          type: img.type,
        }))
      };
    }

    const experience = await prisma.experience.update({
      where: { id },
      data: updateData,
      include: {
        host: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImageUrl: true,
          }
        },
        country: true,
        location: true,
        media: true,
      }
    });

    return NextResponse.json({
      message: 'Experience updated successfully',
      experience
    });
  } catch (error) {
    console.error('[Experience Update] Error:', error);
    return NextResponse.json({
      error: 'Failed to update experience',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
