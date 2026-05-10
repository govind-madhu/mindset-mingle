import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { Storage } from '@google-cloud/storage';
import { getApiUser } from '@/lib/apiAuth';

export const dynamic = "force-dynamic";
export const runtime = 'nodejs';

const prisma = new PrismaClient();

// Initialize Google Cloud Storage
const storage = new Storage({
  projectId: process.env.GCP_PROJECT_ID,
  keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
});
const bucket = storage.bucket(process.env.GCS_BUCKET_NAME || 'mindset-mingle-uploads');

/**
 * Helper function to delete uploaded files from GCS (rollback on error)
 */
async function deleteUploadedFiles(urls: string[]) {
  const bucketName = process.env.GCS_BUCKET_NAME || 'mindset-mingle-uploads';
  
  for (const url of urls) {
    try {
      // Extract file path from URL
      // URL format: https://storage.googleapis.com/bucket-name/path/to/file
      const urlParts = url.split(`${bucketName}/`);
      if (urlParts.length === 2) {
        const filePath = urlParts[1];
        await bucket.file(filePath).delete();
        console.log(`Deleted file: ${filePath}`);
      }
    } catch (error) {
      console.error(`Failed to delete file ${url}:`, error);
      // Continue with other deletions even if one fails
    }
  }
}

/**
 * POST - Create a new event with pre-uploaded images
 */
export async function POST(request: NextRequest) {
  const uploadedUrls: string[] = [];
  
  try {
    // Require authentication
    const user = await getApiUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Authentication required' },
        { status: 401 }
      );
    }

    // Check if user has HOST or ADMIN role
    if (!['HOST', 'ADMIN', 'SUPER_ADMIN', 'COUNTRY_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Forbidden', message: 'Only hosts and admins can create events' },
        { status: 403 }
      );
    }

    const body = await request.json();
    
    const {
      title,
      description,
      dateTime,
      dateRanges,
      price,
      type,
      maxParticipants,
      agenda,
      hostId,
      countryId,
      locationId,
      venue,
      duration,
      ageLimit,
      locationLink,
      includes,
      paymentMethod,
      status,
      userId,
      userRole,
      images, // Array of { url: string, type: 'IMAGE' | 'THUMBNAIL' }
    } = body;

    console.log('🔍 Creating event with images:', {
      title,
      imageCount: images?.length || 0,
      hasUserId: !!userId,
      userRole
    });

    // Validate required fields
    if (!title || !description || (!dateTime && !dateRanges) || !hostId || !locationId) {
      return NextResponse.json({ 
        error: 'Title, description, (dateTime or dateRanges), hostId, and locationId are required' 
      }, { status: 400 });
    }

    // Validate at least one image (thumbnail) is provided
    if (!images || images.length === 0) {
      return NextResponse.json({ 
        error: 'At least one image (thumbnail) is required' 
      }, { status: 400 });
    }

    // Track uploaded URLs for rollback
    uploadedUrls.push(...images.map((img: any) => img.url));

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
      host: {
        connect: { id: hostId }
      },
      location: {
        connect: { id: locationId }
      },
      ...(userId && { createdBy: { connect: { id: userId } } }),
      status: status || 'ACTIVE',
      venue: venue || null,
      locationLink: Array.isArray(locationLink) ? locationLink : (locationLink ? [locationLink] : []),
      duration: duration || null,
      ageLimit: ageLimit || null,
      includes: Array.isArray(includes) ? includes : (typeof includes === 'string' && includes ? [includes] : []),
      paymentMethod: paymentMethod || 'BOTH',
    };

    // Handle date fields
    if (dateRanges && Array.isArray(dateRanges) && dateRanges.length > 0) {
      eventData.dateRanges = dateRanges;
      // Set dateTime to first start for legacy support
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

    // Set thumbnailUrl from THUMBNAIL type image
    const thumbnailImage = images.find((img: any) => img.type === 'THUMBNAIL');
    if (thumbnailImage) {
      eventData.thumbnailUrl = thumbnailImage.url;
    }

    // Create event
    const event = await prisma.event.create({ 
      data: eventData,
      include: {
        host: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          }
        },
        location: {
          select: {
            id: true,
            name: true,
          }
        }
      }
    });

    // Create media records for all uploaded images
    if (images && images.length > 0) {
      await prisma.media.createMany({
        data: images.map((img: any) => ({
          url: img.url,
          type: img.type,
          eventId: event.id,
        }))
      });
    }

    console.log('✅ Event created successfully:', {
      id: event.id,
      title: event.title,
      imageCount: images.length
    });

    return NextResponse.json({ 
      message: 'Event created successfully', 
      event: {
        id: event.id,
        title: event.title,
        description: event.description,
        price: event.price,
        thumbnailUrl: eventData.thumbnailUrl,
        venue: event.venue,
        duration: event.duration,
        locationLink: event.locationLink,
        ageLimit: event.ageLimit,
        dateTime: event.dateTime,
        dateRanges: typeof (event as any)["dateRanges"] !== "undefined" ? (event as any)["dateRanges"] : null,
      }
    }, { status: 201 });

  } catch (error: any) {
    console.error('❌ Error creating event:', error);
    
    // Rollback: Delete uploaded files from GCS
    if (uploadedUrls.length > 0) {
      console.log('🔄 Rolling back uploaded files...');
      await deleteUploadedFiles(uploadedUrls);
    }

    return NextResponse.json({ 
      error: 'Failed to create event',
      details: error.message || 'Unknown error'
    }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}

/**
 * PUT - Update an existing event with image changes
 */
export async function PUT(request: NextRequest) {
  const uploadedUrls: string[] = [];
  
  try {
    const body = await request.json();
    
    const {
      id,
      title,
      description,
      dateTime,
      dateRanges,
      price,
      type,
      maxParticipants,
      agenda,
      hostId,
      countryId,
      locationId,
      venue,
      duration,
      ageLimit,
      locationLink,
      includes,
      paymentMethod,
      status,
      newImages, // Array of { url: string, type: 'IMAGE' | 'THUMBNAIL' }
      deleteMediaIds, // Array of media IDs to delete (optional)
    } = body;

    console.log('🔍 Updating event:', {
      id,
      title,
      newImageCount: newImages?.length || 0,
      deleteCount: deleteMediaIds?.length || 0
    });

    // Validate required fields
    if (!id) {
      return NextResponse.json({ 
        error: 'Event ID is required' 
      }, { status: 400 });
    }

    // Check if event exists
    const existingEvent = await prisma.event.findUnique({
      where: { id: parseInt(id) },
      include: {
        media: true
      }
    });

    if (!existingEvent) {
      return NextResponse.json({ 
        error: 'Event not found' 
      }, { status: 404 });
    }

    // Track new uploaded URLs for potential rollback
    if (newImages && newImages.length > 0) {
      uploadedUrls.push(...newImages.map((img: any) => img.url));
    }

    // Prepare update data
    const updateData: any = {
      ...(title && { title }),
      ...(description && { description }),
      ...(typeof price !== 'undefined' && { price }),
      ...(type && { type }),
      ...(typeof maxParticipants !== 'undefined' && { maxParticipants }),
      ...(agenda && { agenda }),
      ...(hostId && { host: { connect: { id: hostId } } }),
      ...(locationId && { location: { connect: { id: locationId } } }),
      ...(venue !== undefined && { venue }),
      ...(duration !== undefined && { duration }),
      ...(ageLimit !== undefined && { ageLimit }),
      ...(paymentMethod && { paymentMethod }),
      ...(status && { status }),
    };

    // Handle array fields properly
    if (locationLink !== undefined) {
      updateData.locationLink = Array.isArray(locationLink) 
        ? locationLink 
        : (typeof locationLink === 'string' && locationLink ? [locationLink] : []);
    }

    if (includes !== undefined) {
      updateData.includes = Array.isArray(includes) 
        ? includes 
        : (typeof includes === 'string' && includes ? [includes] : []);
    }

    // Handle date fields
    if (dateRanges && Array.isArray(dateRanges) && dateRanges.length > 0) {
      updateData.dateRanges = dateRanges;
      if (!dateTime && dateRanges[0]?.start) {
        updateData.dateTime = new Date(dateRanges[0].start);
      }
    } else if (dateTime) {
      updateData.dateTime = new Date(dateTime);
    }

    // Update thumbnailUrl if new thumbnail provided
    if (newImages && newImages.length > 0) {
      const thumbnailImage = newImages.find((img: any) => img.type === 'THUMBNAIL');
      if (thumbnailImage) {
        updateData.thumbnailUrl = thumbnailImage.url;
      }
    }

    // Update event
    const event = await prisma.event.update({
      where: { id: parseInt(id) },
      data: updateData,
    });

    // Handle media changes
    if (newImages && newImages.length > 0) {
      await prisma.media.createMany({
        data: newImages.map((img: any) => ({
          url: img.url,
          type: img.type,
          eventId: event.id,
        }))
      });
    }

    // Delete old media if specified
    if (deleteMediaIds && deleteMediaIds.length > 0) {
      // Get URLs of media to delete for GCS cleanup
      const mediaToDelete = await prisma.media.findMany({
        where: {
          id: { in: deleteMediaIds },
          eventId: event.id
        }
      });
      
      const urlsToDelete = mediaToDelete.map(m => m.url);
      
      // Delete from database
      await prisma.media.deleteMany({
        where: {
          id: { in: deleteMediaIds },
          eventId: event.id
        }
      });
      
      // Delete from GCS
      await deleteUploadedFiles(urlsToDelete);
    }

    console.log('✅ Event updated successfully:', {
      id: event.id,
      title: event.title
    });

    return NextResponse.json({ 
      message: 'Event updated successfully', 
      event
    });

  } catch (error: any) {
    console.error('❌ Error updating event:', error);
    
    // Rollback: Delete newly uploaded files from GCS
    if (uploadedUrls.length > 0) {
      console.log('🔄 Rolling back uploaded files...');
      await deleteUploadedFiles(uploadedUrls);
    }

    return NextResponse.json({ 
      error: 'Failed to update event',
      details: error.message || 'Unknown error'
    }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}
