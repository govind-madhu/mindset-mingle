import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { Storage } from '@google-cloud/storage';import { getApiUser } from '@/lib/apiAuth';
export const dynamic = "force-dynamic";
export const runtime = 'nodejs';

const prisma = new PrismaClient();

const BUCKET_NAME = process.env.GCS_BUCKET_NAME || '';

/**
 * Get Storage instance for cleanup operations
 */
function getStorage(): Storage {
  const serviceAccountKey = process.env.GCP_SERVICE_ACCOUNT_KEY;
  
  if (serviceAccountKey) {
    try {
      const credentials = JSON.parse(serviceAccountKey);
      return new Storage({
        projectId: process.env.GCP_PROJECT_ID,
        credentials,
      });
    } catch (err) {
      console.error('[GCS] Failed to parse GCP_SERVICE_ACCOUNT_KEY:', err);
      throw new Error('Invalid GCP_SERVICE_ACCOUNT_KEY format');
    }
  } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return new Storage({
      projectId: process.env.GCP_PROJECT_ID,
      keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    });
  } else {
    return new Storage({
      projectId: process.env.GCP_PROJECT_ID,
    });
  }
}

/**
 * Delete uploaded files from GCS (rollback on error)
 */
async function deleteUploadedFiles(imageUrls: string[]): Promise<void> {
  if (!imageUrls || imageUrls.length === 0) return;
  
  try {
    const storage = getStorage();
    const bucket = storage.bucket(BUCKET_NAME);
    
    const deletePromises = imageUrls.map(async (url) => {
      try {
        // Extract file path from URL
        const urlObj = new URL(url);
        const filePath = urlObj.pathname.replace(`/${BUCKET_NAME}/`, '');
        await bucket.file(filePath).delete();
        console.log(`[Cleanup] Deleted: ${filePath}`);
      } catch (err) {
        console.error(`[Cleanup] Failed to delete ${url}:`, err);
      }
    });
    
    await Promise.all(deletePromises);
  } catch (error) {
    console.error('[Cleanup] Error during file deletion:', error);
  }
}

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
      venueLink,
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
    const dataToCreate: any = {
      title,
      description,
      shortDescription: shortDescription || null,
      venueLink: venueLink || null,
      price: parseFloat(price),
      category: Array.isArray(category) ? category : [],
      language: language || null,
      duration: duration || null,
      maxParticipants: parseInt(maxParticipants) || 10,
      includes: Array.isArray(includes) ? includes : [],
      highlights: Array.isArray(highlights) ? highlights : [],
      status: status || 'ACTIVE',
      isDeactivated: isDeactivated || false,
      paymentMethod: paymentMethod || 'BOTH',
      imageUrl: null, // Deprecated field
      // Connect relations using proper Prisma syntax
      host: {
        connect: { id: hostId }
      },
      country: {
        connect: { id: countryId }
      },
    };

    // Optional: Connect createdBy if userId is provided
    if (userId) {
      dataToCreate.createdBy = {
        connect: { id: userId }
      };
    }

    if (locationId) {
      dataToCreate.location = {
        connect: { id: locationId }
      };
    }

    if (images && images.length > 0) {
      dataToCreate.media = {
        create: images.map((img: ImageMetadata) => ({
          url: img.url,
          type: img.type,
        }))
      };
    }

    // Track uploaded image URLs for potential rollback
    const uploadedUrls = images ? images.map((img: ImageMetadata) => img.url) : [];

    try {
      const experience = await prisma.experience.create({
        data: dataToCreate,
        include: {
          host: {
            select: {
              id: true,
              name: true,
              email: true,
              profilePicture: true,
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
    } catch (dbError) {
      // Rollback: Delete uploaded images if database creation fails
      console.error('[Experience Create] Database error, rolling back uploaded files:', dbError);
      
      if (uploadedUrls.length > 0) {
        await deleteUploadedFiles(uploadedUrls);
        console.log(`[Rollback] Deleted ${uploadedUrls.length} orphaned files`);
      }
      
      throw dbError; // Re-throw to be caught by outer catch
    }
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
      venueLink,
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
      venueLink: venueLink || null,
      price: parseFloat(price),
      category: Array.isArray(category) ? category : [],
      language: language || null,
      duration: duration || null,
      maxParticipants: parseInt(maxParticipants) || 10,
      includes: Array.isArray(includes) ? includes : [],
      highlights: Array.isArray(highlights) ? highlights : [],
      status: status || 'ACTIVE',
      isDeactivated: isDeactivated || false,
      paymentMethod: paymentMethod || 'BOTH',
      host: {
        connect: { id: hostId }
      },
      country: {
        connect: { id: countryId }
      },
    };

    if (locationId) {
      updateData.location = {
        connect: { id: locationId }
      };
    }

    // Handle media deletion - delete from both DB and GCS
    let urlsToDelete: string[] = [];
    if (deleteMediaIds && deleteMediaIds.length > 0) {
      // Get URLs before deleting from DB
      const mediaToDelete = await prisma.media.findMany({
        where: {
          id: { in: deleteMediaIds },
          experienceId: id
        }
      });
      urlsToDelete = mediaToDelete.map(m => m.url);
      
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
            profilePicture: true,
          }
        },
        country: true,
        location: true,
        media: true,
      }
    });

    // Delete files from GCS after successful DB update
    if (urlsToDelete.length > 0) {
      await deleteUploadedFiles(urlsToDelete);
      console.log(`🗑️ Deleted ${urlsToDelete.length} files from GCS`);
    }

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
