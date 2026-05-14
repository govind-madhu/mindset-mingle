import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { uploadToGCS, STORAGE_FOLDERS } from '@/lib/storage';
import { sendExperienceApprovalNotification, sendExperienceRejectionNotification } from '@/lib/bookingNotifications';

export const dynamic = "force-dynamic";
export const runtime = 'nodejs';
// Increase body size limit to 50MB for image uploads
export const maxDuration = 60; // 60 seconds max execution time

// File size limits
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB per image
const MAX_FILE_SIZE_MB = 5;

const prisma = new PrismaClient();

function parseExistingImageUrls(raw: string | null): string[] {
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((item: any) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object' && typeof item.url === 'string') {
          return item.url;
        }
        return '';
      })
      .filter((url: string) => url.trim().length > 0);
  } catch {
    return [];
  }
}

/**
 * POST - Create a new experience with image uploads
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    // Extract form fields
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const shortDescription = formData.get('shortDescription') as string;
    const price = formData.get('price') as string;
    const category = (() => {
      try {
        const raw = formData.get('category');
        if (!raw) return [];
        if (typeof raw === 'string') {
          const parsed = JSON.parse(raw);
          return Array.isArray(parsed) ? parsed : [raw];
        }
        return [];
      } catch {
        return [];
      }
    })();
    const language = formData.get('language') as string;
    const duration = formData.get('duration') as string;
    const maxParticipants = formData.get('maxParticipants') as string;
    const hostId = formData.get('hostId') as string;
    const countryId = formData.get('countryId') as string;
    const locationId = formData.get('locationId') as string;
    const userId = formData.get('userId') as string;
    const userRole = formData.get('userRole') as string;
    const status = formData.get('status') as string;
    const isDeactivatedStr = formData.get('isDeactivated') as string;
    const isDeactivated = isDeactivatedStr === 'true';
    const paymentMethod = (formData.get('paymentMethod') as string) || 'BOTH';

    // Parse JSON fields
    const includes = JSON.parse(formData.get('includes') as string || '[]');
    const highlights = JSON.parse(formData.get('highlights') as string || '[]');

    // Get thumbnail and experience images
    const thumbnailFile = formData.get('thumbnail') as File;
    let imageFiles: File[] = [];
    try {
      imageFiles = (formData.getAll('images') as File[]).filter(f => f instanceof File && f.size > 0);
    } catch {
      imageFiles = [];
    }

    // Validate file sizes
    if (thumbnailFile && thumbnailFile.size > MAX_FILE_SIZE) {
      return NextResponse.json({
        error: `Thumbnail image size exceeds ${MAX_FILE_SIZE_MB}MB limit`
      }, { status: 400 });
    }
    
    for (const file of imageFiles) {
      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json({
          error: `Image "${file.name}" exceeds ${MAX_FILE_SIZE_MB}MB limit`
        }, { status: 400 });
      }
    }

    // Validate required fields
    if (!title || !description || !price || !hostId || !countryId || !locationId) {
      return NextResponse.json({
        error: 'Title, description, price, hostId, countryId, and locationId are required'
      }, { status: 400 });
    }

    // Role-based validation
    if (userRole && userId && userRole !== 'ADMIN') {
      if (userRole === 'COUNTRY_HEAD') {
        const country = await prisma.country.findFirst({
          where: { countryHeadId: userId }
        });
        if (!country || country.id !== countryId) {
          return NextResponse.json({
            error: 'You can only create experiences in your assigned country'
          }, { status: 403 });
        }
      } else if (userRole === 'SUBLOCATION_PARTNER') {
        const location = await prisma.location.findFirst({
          where: { locationHeadId: userId }
        });
        if (!location || location.id !== locationId) {
          return NextResponse.json({
            error: 'You can only create experiences in your assigned location'
          }, { status: 403 });
        }
      }
    }

    // Create experience first
    const experience = await prisma.experience.create({
      data: {
        title,
        description,
        shortDescription: shortDescription || description.substring(0, 100),
        price: parseFloat(price),
        category: Array.isArray(category) ? category : (typeof category === 'string' ? [category] : []),
        language: language || 'English',
        duration: duration || '2 hours',
        maxParticipants: parseInt(maxParticipants) || 10,
        includes,
        highlights,
        paymentMethod: paymentMethod as any,
        hostId,
        countryId,
        locationId,
        createdById: userId || null,
        status: (status as any) || 'ACTIVE',
        isDeactivated: isDeactivated || false,
      },
    });

    const uploadedImages: string[] = [];
    const uploadErrors: string[] = [];
    let thumbnailUrl = '';

    console.log('⏳ Uploading images...');

    // Upload thumbnail to GCS
    if (thumbnailFile && thumbnailFile instanceof File && thumbnailFile.size > 0) {
      try {
        console.log('⏳ Uploading thumbnail...');
        thumbnailUrl = await uploadToGCS(thumbnailFile as File, STORAGE_FOLDERS.EXPERIENCES);
        await prisma.media.create({ 
          data: { 
            url: thumbnailUrl, 
            type: 'THUMBNAIL', 
            experienceId: experience.id 
          } 
        });
        console.log('✅ Thumbnail uploaded successfully');
      } catch (e) {
        console.error('❌ Thumbnail upload failed:', e);
        uploadErrors.push('Thumbnail upload failed');
      }
    }

    // Upload additional images to GCS
    if (imageFiles.length > 0) {
      console.log(`⏳ Uploading ${imageFiles.length} gallery images...`);
      for (let i = 0; i < imageFiles.length; i++) {
        const imageFile = imageFiles[i];
        if (imageFile && imageFile instanceof File && imageFile.size > 0) {
          try {
            console.log(`⏳ Uploading image ${i + 1}/${imageFiles.length}...`);
            const imageUrl = await uploadToGCS(imageFile, STORAGE_FOLDERS.EXPERIENCES);
            uploadedImages.push(imageUrl);
            await prisma.media.create({ 
              data: { 
                url: imageUrl, 
                type: 'IMAGE', 
                experienceId: experience.id 
              } 
            });
            console.log(`✅ Image ${i + 1}/${imageFiles.length} uploaded`);
          } catch (e) {
            console.error(`❌ Gallery image ${i + 1} upload failed:`, e);
            uploadErrors.push(`Image ${i + 1} upload failed`);
          }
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
          uploadedImages.push(url);
          await prisma.media.create({ 
            data: { 
              url, 
              type: 'IMAGE', 
              experienceId: experience.id 
            } 
          });
        }
      }
    } catch (err) {
      console.error('Error processing external URLs:', err);
      uploadErrors.push('External URLs processing failed');
    }

    // All uploads complete - now send success response
    const successMessage = uploadErrors.length > 0 
      ? `Experience created with some upload issues: ${uploadErrors.join(', ')}`
      : 'Experience created successfully with all images uploaded';

    console.log('✅ Upload complete:', {
      id: experience.id,
      title: experience.title,
      thumbnailUrl,
      imagesCount: uploadedImages.length,
      errors: uploadErrors.length
    });

    return NextResponse.json({
      message: successMessage,
      experience: {
        id: experience.id,
        title: experience.title,
        description: experience.description,
        price: experience.price,
        highlights: experience.highlights,
        thumbnail: thumbnailUrl,
        images: uploadedImages,
      },
      uploadErrors: uploadErrors.length > 0 ? uploadErrors : undefined
    });
  } catch (error) {
    console.error('❌ Error creating experience:', error);
    return NextResponse.json({ 
      error: 'Failed to create experience',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

/**
 * PUT - Update an existing experience with image uploads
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
    const shortDescription = formData.get('shortDescription') as string;
    const price = formData.get('price') as string;
    const language = formData.get('language') as string;
    const duration = formData.get('duration') as string;
    const categoryRaw = formData.get('category');
    const category = categoryRaw !== null ? (() => {
      try {
        if (typeof categoryRaw === 'string') {
          const parsed = JSON.parse(categoryRaw);
          return Array.isArray(parsed) ? parsed : [categoryRaw];
        }
        return [];
      } catch {
        return [];
      }
    })() : undefined;
    const maxParticipants = formData.get('maxParticipants') as string;
    const hostId = formData.get('hostId') as string;
    const countryId = formData.get('countryId') as string;
    const locationId = formData.get('locationId') as string;
    const status = formData.get('status') as string;
    const isDeactivatedStr = formData.get('isDeactivated') as string;
    let isDeactivated = undefined;
    if (isDeactivatedStr === 'true') isDeactivated = true;
    if (isDeactivatedStr === 'false') isDeactivated = false;
    const paymentMethod = (formData.get('paymentMethod') as string) || undefined;

    // Parse JSON fields
    const includes = JSON.parse(formData.get('includes') as string || '[]');
    const highlights = JSON.parse(formData.get('highlights') as string || '[]');

    // Get thumbnail and experience images
    const thumbnailFile = formData.get('thumbnail');
    let imageFiles: File[] = [];
    try {
      imageFiles = (formData.getAll('images') as File[]).filter(f => f instanceof File && f.size > 0);
    } catch {
      imageFiles = [];
    }

    // Validate file sizes
    if (thumbnailFile && thumbnailFile instanceof File && thumbnailFile.size > MAX_FILE_SIZE) {
      return NextResponse.json({
        error: `Thumbnail image size exceeds ${MAX_FILE_SIZE_MB}MB limit`
      }, { status: 400 });
    }
    
    for (const file of imageFiles) {
      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json({
          error: `Image "${file.name}" exceeds ${MAX_FILE_SIZE_MB}MB limit`
        }, { status: 400 });
      }
    }

    // List of existing gallery image URLs to preserve
    const existingImagesRaw = formData.get('existingImages') as string | null;
    const existingImages = parseExistingImageUrls(existingImagesRaw);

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

    // Validate required fields
    if (!id || !title || !description || !price || !hostId || !countryId || !locationId) {
      return NextResponse.json({
        error: 'ID, title, description, price, hostId, countryId, and locationId are required'
      }, { status: 400 });
    }

    // AuthZ: only ADMIN or creator/host can update (including deactivate/status changes)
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

    const existingExperience = await prisma.experience.findUnique({
      where: { id },
      select: { 
        id: true, 
        hostId: true, 
        createdById: true,
        locationId: true, // Need location to check Location Head permissions
        status: true, // Need previous status to detect changes
        host: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          }
        }
      },
    });
    if (!existingExperience) {
      return NextResponse.json({ error: 'Experience not found' }, { status: 404 });
    }
    
    // Authorization check
    let isAuthorized = false;
    if (effectiveUserRole === 'ADMIN') {
      isAuthorized = true;
    } else if (effectiveUserRole === 'SUBLOCATION_PARTNER') {
      // Location Head can approve experiences in their assigned location
      const location = await prisma.location.findUnique({
        where: { id: existingExperience.locationId },
        select: { locationHeadId: true }
      });
      if (location?.locationHeadId === effectiveUserId) {
        isAuthorized = true;
      }
    }
    
    // Check if user is the creator/host
    if (!isAuthorized) {
      const creatorId = (existingExperience as any).createdById || existingExperience.hostId || null;
      if (creatorId && creatorId === effectiveUserId) {
        isAuthorized = true;
      }
    }
    
    if (!isAuthorized) {
      return NextResponse.json({ error: 'Forbidden: You do not have permission to modify this experience' }, { status: 403 });
    }

    // Handle image deletions only when the client explicitly sends a
    // preservation list. Omitting existingImages should never wipe media.
    if (existingImagesRaw !== null) {
      try {
        // Get all current media for this experience
        const currentMedia = await prisma.media.findMany({
          where: { 
            experienceId: id,
            url: { not: { equals: '' } }
          },
          select: { id: true, url: true, type: true }
        });

        // Get legacy thumbnail fields. Newer records usually keep the
        // thumbnail as a Media row with type THUMBNAIL.
        const currentExperience = await prisma.experience.findUnique({
          where: { id },
          select: { imageUrl: true, thumbnailUrl: true }
        });

        const preserveUrls = new Set(existingImages);
        if (currentExperience?.imageUrl) preserveUrls.add(currentExperience.imageUrl);
        if (currentExperience?.thumbnailUrl) preserveUrls.add(currentExperience.thumbnailUrl);

        const hasNewThumbnail = thumbnailFile instanceof File && thumbnailFile.size > 0;
        if (!hasNewThumbnail) {
          currentMedia
            .filter(media => media.type === 'THUMBNAIL')
            .forEach(media => preserveUrls.add(media.url));
        }

        // Find media to delete: those not in the preserved URLs.
        const mediaToDelete = currentMedia.filter(media => 
          !preserveUrls.has(media.url)
        );

        if (mediaToDelete.length > 0) {
          await prisma.media.deleteMany({
            where: {
              id: { in: mediaToDelete.map(m => m.id) }
            }
          });
        }
      } catch (err) {
        console.error('Error deleting images:', err);
      }
    }

    // Handle explicit image ID deletions (legacy support)
    if (removedImageIds.length > 0) {
      try {
        await prisma.media.deleteMany({
          where: {
            experienceId: id,
            id: { in: removedImageIds }
          }
        });
      } catch (err) {
        console.error('Error deleting images by ID:', err);
      }
    }

    // Detect status change for notifications
    const previousStatus = existingExperience.status;
    const statusChanged = status && status !== previousStatus;

    // Update experience
    const experience = await prisma.experience.update({
      where: { id },
      data: {
        title,
        description,
        shortDescription: shortDescription || description.substring(0, 100),
        price: parseFloat(price),
        category: Array.isArray(category) ? category : (typeof category === 'string' ? [category] : []),
        language: language || 'English',
        duration: duration || '2 hours',
        maxParticipants: parseInt(maxParticipants) || 10,
        includes,
        highlights,
        paymentMethod: paymentMethod as any,
        hostId,
        countryId,
        locationId,
        status: (status as any) || undefined,
        isDeactivated: isDeactivated !== undefined ? isDeactivated : undefined,
      },
    });

    let thumbnailUrl = '';
    const uploadedImages: string[] = [];
    const uploadErrors: string[] = [];

    console.log('⏳ Uploading updated images...');

    // Upload new thumbnail to GCS
    if (thumbnailFile && thumbnailFile instanceof File && thumbnailFile.size > 0) {
      try {
        console.log('⏳ Uploading new thumbnail...');
        thumbnailUrl = await uploadToGCS(thumbnailFile, STORAGE_FOLDERS.EXPERIENCES);
        await prisma.media.create({ 
          data: { 
            url: thumbnailUrl, 
            type: 'THUMBNAIL', 
            experienceId: id 
          } 
        });
        console.log('✅ Thumbnail uploaded successfully');
      } catch (e) {
        console.error('❌ Thumbnail upload failed:', e);
        uploadErrors.push('Thumbnail upload failed');
      }
    }

    // Upload new gallery images to GCS
    if (imageFiles.length > 0) {
      console.log(`⏳ Uploading ${imageFiles.length} new gallery images...`);
      for (let i = 0; i < imageFiles.length; i++) {
        const imageFile = imageFiles[i];
        if (imageFile && imageFile.size > 0) {
          try {
            console.log(`⏳ Uploading image ${i + 1}/${imageFiles.length}...`);
            const imageUrl = await uploadToGCS(imageFile as File, STORAGE_FOLDERS.EXPERIENCES);
            uploadedImages.push(imageUrl);
            await prisma.media.create({ 
              data: { 
                url: imageUrl, 
                type: 'IMAGE', 
                experienceId: id 
              } 
            });
            console.log(`✅ Image ${i + 1}/${imageFiles.length} uploaded`);
          } catch (e) {
            console.error(`❌ Gallery image ${i + 1} upload failed:`, e);
            uploadErrors.push(`Image ${i + 1} upload failed`);
          }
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
          uploadedImages.push(url);
          await prisma.media.create({ 
            data: { 
              url, 
              type: 'IMAGE', 
              experienceId: id 
            } 
          });
        }
      }
    } catch (err) {
      console.error('Error processing external URLs:', err);
      uploadErrors.push('External URLs processing failed');
    }

    const successMessage = uploadErrors.length > 0 
      ? `Experience updated with some upload issues: ${uploadErrors.join(', ')}`
      : 'Experience updated successfully with all images uploaded';

    console.log('✅ Update complete:', {
      id: experience.id,
      title: experience.title,
      newThumbnail: thumbnailUrl,
      newImagesCount: uploadedImages.length,
      errors: uploadErrors.length
    });

    // Send notification emails if status changed and admin/location head is making the change
    if (statusChanged && (effectiveUserRole === 'ADMIN' || effectiveUserRole === 'SUBLOCATION_PARTNER') && existingExperience.host) {
      const hostName = `${existingExperience.host.firstName || ''} ${existingExperience.host.lastName || ''}`.trim() || 'Host';
      const hostEmail = existingExperience.host.email;

      try {
        if (status === 'ACTIVE' && previousStatus === 'PENDING') {
          // Experience was approved
          await sendExperienceApprovalNotification({
            hostEmail,
            hostName,
            experienceTitle: title,
            experienceId: id,
          });
        } else if (status === 'REJECTED') {
          // Experience was rejected
          await sendExperienceRejectionNotification({
            hostEmail,
            hostName,
            experienceTitle: title,
            experienceId: id,
          });
        }
      } catch (emailError) {
        console.error('[experiences/upload] Failed to send notification email:', emailError);
        // Don't fail the update if email fails
      }
    }

    return NextResponse.json({
      message: successMessage,
      experience: {
        id: experience.id,
        title: experience.title,
        description: experience.description,
        price: experience.price,
        newThumbnail: thumbnailUrl,
        newImages: uploadedImages,
      },
      uploadErrors: uploadErrors.length > 0 ? uploadErrors : undefined
    });
  } catch (error) {
    console.error('❌ Error updating experience:', error);
    return NextResponse.json({ 
      error: 'Failed to update experience',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
