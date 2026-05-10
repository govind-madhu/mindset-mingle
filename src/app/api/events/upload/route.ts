import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { uploadToGCS, STORAGE_FOLDERS } from '@/lib/storage';

export const dynamic = "force-dynamic";
export const runtime = 'nodejs';

// File size limits
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB per image
const MAX_FILE_SIZE_MB = 5;

const prisma = new PrismaClient();

/**
 * POST - Create a new event with image uploads
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    
    // Extract form fields
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const dateTime = formData.get('dateTime') as string;
    const price = formData.get('price') as string;
    const type = formData.get('type') as string;
    const maxParticipants = formData.get('maxParticipants') as string;
    const hostId = formData.get('hostId') as string;
    const countryId = formData.get('countryId') as string;
    const locationId = formData.get('locationId') as string;
    const userId = formData.get('userId') as string;
    const userRole = formData.get('userRole') as string;
    const isPaid = formData.get('isPaid') as string;
    const venue = formData.get('venue') as string;
    const duration = formData.get('duration') as string;
    const ageLimit = formData.get('ageLimit') as string;
    const locationLink = formData.get('locationLink') as string;

    // Parse dateRanges as JSON array
    let dateRanges: any = null;
    const dateRangesRaw = formData.get('dateRanges');
    if (dateRangesRaw) {
      try {
        dateRanges = JSON.parse(dateRangesRaw as string);
      } catch (e) {
        dateRanges = null;
      }
    }

    // Parse includes as string[]
    let includes: string[] = [];
    const includesRaw = formData.get('includes');
    if (includesRaw) {
      try {
        if (typeof includesRaw === 'string') {
          includes = JSON.parse(includesRaw);
          if (!Array.isArray(includes)) includes = [includesRaw];
        }
      } catch {
        includes = typeof includesRaw === 'string' ? [includesRaw] : [];
      }
    }

    // Parse agenda as JSON array
    const agenda = JSON.parse(formData.get('agenda') as string || '[]');
    
    // Get images: thumbnail (preferred) or legacy 'image', and optional gallery/images files
    const thumbnailFile = (formData.get('thumbnail') as File) || (formData.get('image') as File);
    const galleryFiles = [
      ...((formData.getAll('gallery') as File[]) || []),
      ...((formData.getAll('images') as File[]) || []),
    ].filter((f) => f && typeof (f as any).arrayBuffer === 'function' && (f as File).size > 0);

    // Validate file sizes
    if (thumbnailFile && thumbnailFile.size > MAX_FILE_SIZE) {
      return NextResponse.json({
        error: `Thumbnail image size exceeds ${MAX_FILE_SIZE_MB}MB limit`
      }, { status: 400 });
    }
    
    for (const file of galleryFiles) {
      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json({
          error: `Image "${file.name}" exceeds ${MAX_FILE_SIZE_MB}MB limit`
        }, { status: 400 });
      }
    }

    console.log('🔍 Creating event:', {
      title,
      type,
      hasImage: !!thumbnailFile,
      galleryCount: galleryFiles.length,
      isPaid: isPaid === 'true'
    });

    // Validate required fields
    if (!title || !description || (!dateTime && !dateRanges) || !hostId || !locationId) {
      return NextResponse.json({ 
        error: 'Title, description, (dateTime or dateRanges), hostId, and locationId are required' 
      }, { status: 400 });
    }

    // Determine price based on isPaid flag
    const eventPrice = isPaid === 'true' ? parseFloat(price) || 0 : 0;

    // Prepare event data
    const eventData: any = {
      title,
      description,
      price: eventPrice,
      type: type || 'WORKSHOP',
      maxParticipants: parseInt(maxParticipants) || 10,
      agenda,
      hostId,
      locationId,
      venue,
      duration,
      locationLink: locationLink ? [locationLink] : [],
      ageLimit: ageLimit ? parseInt(ageLimit) : null,
      status: 'ACTIVE',
      includes,
      createdById: userId || null,
    };

    // Handle date ranges or single dateTime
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
    } else {
      eventData.dateTime = new Date(dateTime);
    }

    // Create event first
    let event = await prisma.event.create({ data: eventData });

    // Upload thumbnail image to GCS
    const uploadErrors: string[] = [];
    let thumbnailUrl = '';
    
    console.log('⏳ Uploading event images...');
    
    if (thumbnailFile && (thumbnailFile as File).size > 0) {
      try {
        console.log('⏳ Uploading thumbnail...');
        thumbnailUrl = await uploadToGCS(thumbnailFile as File, STORAGE_FOLDERS.EVENTS);
        // Create Media record
        await prisma.media.create({ 
          data: { 
            url: thumbnailUrl, 
            type: 'THUMBNAIL', 
            eventId: event.id 
          } 
        });
        console.log('✅ Thumbnail uploaded successfully');
      } catch (e) {
        console.error('❌ Thumbnail upload failed:', e);
        uploadErrors.push('Thumbnail upload failed');
      }
    }

    // Upload gallery images to GCS
    if (galleryFiles && galleryFiles.length > 0) {
      console.log(`⏳ Uploading ${galleryFiles.length} gallery images...`);
      for (let i = 0; i < galleryFiles.length; i++) {
        const file = galleryFiles[i];
        try {
          console.log(`⏳ Uploading image ${i + 1}/${galleryFiles.length}...`);
          const imageUrl = await uploadToGCS(file as File, STORAGE_FOLDERS.EVENTS);
          await prisma.media.create({ 
            data: { 
              url: imageUrl, 
              type: 'IMAGE', 
              eventId: event.id 
            } 
          });
          console.log(`✅ Image ${i + 1}/${galleryFiles.length} uploaded`);
        } catch (e) {
          console.error(`❌ Gallery image ${i + 1} upload failed:`, e);
          uploadErrors.push(`Image ${i + 1} upload failed`);
        }
      }
    }

    // Handle external image URLs if provided
    try {
      const raw = formData.get('imageUrls') as string | null;
      const urls = raw ? JSON.parse(raw) : [];
      if (Array.isArray(urls)) {
        const validUrls = urls.filter((u: any) => typeof u === 'string' && /^https?:\/\//.test(u));
        for (const url of validUrls) {
          await prisma.media.create({ 
            data: { 
              url, 
              type: 'IMAGE', 
              eventId: event.id 
            } 
          });
        }
      }
    } catch (err) {
      console.error('Error processing external URLs:', err);
    }

    // Update event with thumbnail URL if available
    if (thumbnailUrl) {
      try {
        event = await prisma.event.update({
          where: { id: event.id },
          data: { thumbnailUrl } as any,
        });
      } catch (e) {
        console.error('Failed to set thumbnailUrl:', e);
      }
    }

    console.log('✅ Upload complete:', {
      id: event.id,
      title: event.title,
      thumbnailUrl,
      errors: uploadErrors.length
    });

    const successMessage = uploadErrors.length > 0 
      ? `Event created with some upload issues: ${uploadErrors.join(', ')}`
      : 'Event created successfully with all images uploaded';

    return NextResponse.json({ 
      message: successMessage, 
      event: {
        id: event.id,
        title: event.title,
        description: event.description,
        price: event.price,
        thumbnailUrl,
        dateTime: event.dateTime,
        dateRanges: typeof (event as any)["dateRanges"] !== "undefined" ? (event as any)["dateRanges"] : null,
      },
      uploadErrors: uploadErrors.length > 0 ? uploadErrors : undefined
    });
  } catch (error) {
    console.error('❌ Error creating event:', error);
    return NextResponse.json({ 
      error: 'Failed to create event',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

/**
 * PUT - Update an existing event with image uploads
 */
export async function PUT(request: NextRequest) {
  try {
    const formData = await request.formData();
    
    // Extract form fields
    const id = formData.get('id') as string;
    const userId = (formData.get('userId') as string) || '';
    const userRole = (formData.get('userRole') as string) || '';
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const dateTime = formData.get('dateTime') as string;
    const price = formData.get('price') as string;
    const type = formData.get('type') as string;
    const maxParticipants = formData.get('maxParticipants') as string;
    const hostId = formData.get('hostId') as string;
    const countryId = formData.get('countryId') as string;
    const locationId = formData.get('locationId') as string;
    const isPaid = formData.get('isPaid') as string;
    const venue = formData.get('venue') as string;
    const duration = formData.get('duration') as string;
    const ageLimit = formData.get('ageLimit') as string;
    const locationLink = formData.get('locationLink') as string;
    const paymentMethod = (formData.get('paymentMethod') as string) || 'BOTH';

    // Parse dateRanges
    let dateRanges: any = null;
    const dateRangesRaw = formData.get('dateRanges');
    if (dateRangesRaw) {
      try {
        dateRanges = JSON.parse(dateRangesRaw as string);
      } catch (e) {
        dateRanges = null;
      }
    }

    // Parse includes
    let includes: string[] = [];
    const includesRaw = formData.get('includes');
    if (includesRaw) {
      try {
        if (typeof includesRaw === 'string') {
          includes = JSON.parse(includesRaw);
          if (!Array.isArray(includes)) includes = [includesRaw];
        }
      } catch {
        includes = typeof includesRaw === 'string' ? [includesRaw] : [];
      }
    }

    // Parse agenda
    const agenda = JSON.parse(formData.get('agenda') as string || '[]');

    // Get images
    const thumbnailFile = (formData.get('thumbnail') as File) || (formData.get('image') as File);
    const galleryFiles = [
      ...((formData.getAll('gallery') as File[]) || []),
      ...((formData.getAll('images') as File[]) || []),
    ].filter((f) => f && typeof (f as any).arrayBuffer === 'function' && (f as File).size > 0);

    // Validate file sizes
    if (thumbnailFile && thumbnailFile.size > MAX_FILE_SIZE) {
      return NextResponse.json({
        error: `Thumbnail image size exceeds ${MAX_FILE_SIZE_MB}MB limit`
      }, { status: 400 });
    }
    
    for (const file of galleryFiles) {
      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json({
          error: `Image "${file.name}" exceeds ${MAX_FILE_SIZE_MB}MB limit`
        }, { status: 400 });
      }
    }

    // Parse images to keep
    const existingImages: string[] = (() => {
      try {
        const raw = formData.get('existingImages') as string | null;
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter((s: any) => typeof s === 'string') : [];
      } catch {
        return [];
      }
    })();

    // Parse removed image IDs
    const removedImageIds: string[] = (() => {
      try {
        const raw = formData.get('removeImageIds') as string | null;
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter((s: any) => typeof s === 'string') : [];
      } catch {
        return [];
      }
    })();

    console.log('🔍 Updating event:', {
      id,
      title,
      hasNewThumbnail: !!thumbnailFile,
      newGalleryCount: galleryFiles.length,
      existingImagesCount: existingImages.length,
      removedIdsCount: removedImageIds.length
    });

    // Validate required fields
    if (!id || !title || !description || (!dateTime && !dateRanges) || !hostId || !countryId || !locationId) {
      return NextResponse.json({ 
        error: 'ID, title, description, (dateTime or dateRanges), hostId, countryId, and locationId are required' 
      }, { status: 400 });
    }

    // AuthZ: only ADMIN or creator/host can update
    const cookie = request.cookies.get('user')?.value;
    const cookieUser = (() => {
      if (!cookie) return null;
      try {
        const parsed = JSON.parse(decodeURIComponent(cookie));
        return { id: parsed?.id ? String(parsed.id) : null, role: parsed?.role ? String(parsed.role) : null };
      } catch {
        return null;
      }
    })();
    const effectiveUserId = userId || cookieUser?.id || null;
    const effectiveUserRole = userRole || cookieUser?.role || null;
    if (!effectiveUserId || !effectiveUserRole) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const existingEvent = await prisma.event.findUnique({
      where: { id: parseInt(id, 10) },
      select: { id: true, hostId: true, createdById: true },
    });
    if (!existingEvent) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    if (effectiveUserRole !== 'ADMIN') {
      const creatorId = (existingEvent as any).createdById || existingEvent.hostId || null;
      if (!creatorId || creatorId !== effectiveUserId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    // Determine price based on isPaid flag
    const eventPrice = isPaid === 'true' ? parseFloat(price) || 0 : 0;

    // Prepare event data
    const eventData: any = {
      title,
      description,
      price: eventPrice,
      type: type || 'WORKSHOP',
      maxParticipants: parseInt(maxParticipants) || 10,
      agenda,
      hostId,
      locationId,
      venue,
      duration,
      ageLimit: ageLimit ? parseInt(ageLimit) : null,
      includes,
      paymentMethod: paymentMethod || 'BOTH',
      locationLink: (() => {
        if (!locationLink) return [];
        try {
          const parsed = JSON.parse(locationLink);
          if (Array.isArray(parsed)) return parsed.filter(Boolean);
          if (typeof parsed === 'string' && parsed.trim()) return [parsed.trim()];
          return [];
        } catch {
          return typeof locationLink === 'string' && locationLink.trim() ? [locationLink.trim()] : [];
        }
      })(),
    };

    // Handle date ranges or single dateTime
    if (dateRanges && Array.isArray(dateRanges) && dateRanges.length > 0) {
      eventData.dateRanges = dateRanges;
      if (!dateTime && dateRanges[0]?.start) {
        eventData.dateTime = new Date(dateRanges[0].start);
      } else if (!dateTime && typeof dateRanges[0] === 'string') {
        eventData.dateTime = new Date(dateRanges[0]);
      } else if (dateTime) {
        eventData.dateTime = new Date(dateTime);
      }
    } else {
      eventData.dateTime = new Date(dateTime);
    }

    // Update event
    const event = await prisma.event.update({
      where: { id: parseInt(id, 10) },
      data: eventData,
    });

    // Handle image deletions
    if (removedImageIds.length > 0) {
      try {
        await prisma.media.deleteMany({
          where: {
            eventId: parseInt(id, 10),
            id: { in: removedImageIds }
          }
        });
        console.log('🗑️ Deleted images:', removedImageIds.length);
      } catch (err) {
        console.error('Error deleting images:', err);
      }
    }

    // Upload new thumbnail to GCS
    let newThumbnailUrl = '';
    if (thumbnailFile && (thumbnailFile as File).size > 0) {
      try {
        newThumbnailUrl = await uploadToGCS(thumbnailFile as File, STORAGE_FOLDERS.EVENTS);
        await prisma.media.create({ 
          data: { 
            url: newThumbnailUrl, 
            type: 'THUMBNAIL', 
            eventId: parseInt(id, 10) 
          } 
        });
        console.log('✅ New thumbnail uploaded:', newThumbnailUrl);
      } catch (e) {
        console.error('❌ Thumbnail upload failed:', e);
      }
    }

    // Upload new gallery images to GCS
    if (galleryFiles && galleryFiles.length > 0) {
      for (const file of galleryFiles) {
        try {
          const imageUrl = await uploadToGCS(file as File, STORAGE_FOLDERS.EVENTS);
          await prisma.media.create({ 
            data: { 
              url: imageUrl, 
              type: 'IMAGE', 
              eventId: parseInt(id, 10) 
            } 
          });
          console.log('✅ Gallery image uploaded:', imageUrl);
        } catch (e) {
          console.error('❌ Gallery upload failed:', e);
        }
      }
    }

    // Update event with new thumbnail URL if available
    if (newThumbnailUrl) {
      try {
        await prisma.event.update({
          where: { id: event.id },
          data: { thumbnailUrl: newThumbnailUrl } as any,
        });
      } catch (e) {
        console.error('Failed to set thumbnailUrl:', e);
      }
    }

    console.log('✅ Event updated successfully:', {
      id: event.id,
      title: event.title,
      newThumbnailUrl
    });

    return NextResponse.json({ 
      message: 'Event updated successfully', 
      event: {
        id: event.id,
        title: event.title,
        description: event.description,
        price: event.price,
        newThumbnailUrl,
        dateTime: event.dateTime,
        dateRanges: typeof (event as any)["dateRanges"] !== "undefined" ? (event as any)["dateRanges"] : null,
      }
    });
  } catch (error) {
    console.error('❌ Error updating event:', error);
    return NextResponse.json({ 
      error: 'Failed to update event',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
