import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { uploadToGCS, STORAGE_FOLDERS } from '@/lib/storage';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  formatUploadSize,
  MAX_EVENT_GALLERY_IMAGES,
  MAX_UPLOAD_FILE_SIZE_BYTES,
  UploadValidationIssue,
  validateUploadFiles,
} from '@/lib/uploadValidation';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const THUMBNAIL_RULE = `Thumbnail must be JPG, PNG, WEBP, or GIF and smaller than ${formatUploadSize(MAX_UPLOAD_FILE_SIZE_BYTES)}.`;
const GALLERY_RULE = `Gallery accepts up to ${MAX_EVENT_GALLERY_IMAGES} images in JPG, PNG, WEBP, or GIF format, each under ${formatUploadSize(MAX_UPLOAD_FILE_SIZE_BYTES)}.`;

function parseJsonArray(value: FormDataEntryValue | null) {
  if (!value || typeof value !== 'string') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function buildUploadValidationResponse(issues: UploadValidationIssue[]) {
  return NextResponse.json(
    {
      error: 'One or more files did not meet upload requirements.',
      failedFiles: issues,
      rules: {
        thumbnail: THUMBNAIL_RULE,
        gallery: GALLERY_RULE,
        allowedTypes: ALLOWED_IMAGE_MIME_TYPES,
      },
    },
    { status: 400 }
  );
}

async function persistExternalImageUrls(eventId: number, rawUrls: FormDataEntryValue | null) {
  if (!rawUrls || typeof rawUrls !== 'string') return;

  try {
    const urls = JSON.parse(rawUrls);
    if (!Array.isArray(urls)) return;

    const validUrls = urls.filter((url: unknown) => typeof url === 'string' && /^https?:\/\//.test(url));
    for (const url of validUrls) {
      await prisma.media.create({
        data: {
          url,
          type: 'IMAGE',
          eventId,
        },
      });
    }
  } catch (error) {
    console.error('Error processing external event image URLs:', error);
  }
}

async function uploadEventMedia(params: {
  eventId: number;
  thumbnailFiles: File[];
  galleryFiles: File[];
}) {
  const { eventId, thumbnailFiles, galleryFiles } = params;

  let thumbnailUrl = '';
  const uploadedImages: string[] = [];
  const failedFiles: UploadValidationIssue[] = [];

  if (thumbnailFiles[0]) {
    const file = thumbnailFiles[0];
    try {
      thumbnailUrl = await uploadToGCS(file, STORAGE_FOLDERS.EVENTS);
      await prisma.media.create({
        data: {
          url: thumbnailUrl,
          type: 'IMAGE',
          eventId,
        },
      });
    } catch (error) {
      console.error('Event thumbnail upload failed:', error);
      failedFiles.push({
        fileName: file.name,
        reason: error instanceof Error ? error.message : 'Thumbnail upload failed.',
      });
    }
  }

  for (const file of galleryFiles) {
    try {
      const imageUrl = await uploadToGCS(file, STORAGE_FOLDERS.EVENTS);
      uploadedImages.push(imageUrl);
      await prisma.media.create({
        data: {
          url: imageUrl,
          type: 'IMAGE',
          eventId,
        },
      });
    } catch (error) {
      console.error('Event gallery upload failed:', error);
      failedFiles.push({
        fileName: file.name,
        reason: error instanceof Error ? error.message : 'Gallery upload failed.',
      });
    }
  }

  return { thumbnailUrl, uploadedImages, failedFiles };
}

function buildEventData(args: {
  title: string;
  description: string;
  dateTime: string;
  dateRanges: any[];
  price: string;
  type: string;
  maxParticipants: string;
  agenda: any[];
  hostId: string;
  locationId: string;
  venue: string;
  duration: string;
  locationLink: string;
  ageLimit: string;
  includes: string[];
  paymentMethod?: string;
}) {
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
    locationId,
    venue,
    duration,
    locationLink,
    ageLimit,
    includes,
    paymentMethod,
  } = args;

  const eventData: any = {
    title,
    description,
    price: parseFloat(price) || 0,
    type: type || 'WORKSHOP',
    maxParticipants: parseInt(maxParticipants, 10) || 10,
    agenda,
    hostId,
    locationId,
    venue,
    duration,
    locationLink: locationLink ? [locationLink] : [],
    ageLimit: ageLimit ? parseInt(ageLimit, 10) : null,
    includes,
    status: 'ACTIVE',
  };

  if (paymentMethod) {
    eventData.paymentMethod = paymentMethod || 'BOTH';
  }

  if (Array.isArray(dateRanges) && dateRanges.length > 0) {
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

  return eventData;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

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
    const dateRanges = parseJsonArray(formData.get('dateRanges'));
    const includes = parseJsonArray(formData.get('includes'));
    const agenda = parseJsonArray(formData.get('agenda'));

    const rawThumbnail = formData.get('thumbnail') || formData.get('image');
    const thumbnailFiles = rawThumbnail instanceof File && rawThumbnail.size > 0 ? [rawThumbnail] : [];
    const rawGalleryFiles = [
      ...((formData.getAll('gallery') as File[]) || []),
      ...((formData.getAll('images') as File[]) || []),
    ].filter((file) => file instanceof File && file.size > 0);

    if (!title || !description || (!dateTime && dateRanges.length === 0) || !hostId || !locationId) {
      return NextResponse.json(
        { error: 'Title, description, date, host, and location are required.' },
        { status: 400 }
      );
    }

    if (isPaid === 'true' && Number(price) < 0) {
      return NextResponse.json({ error: 'Price must be zero or greater.' }, { status: 400 });
    }

    if (Number(maxParticipants) < 1) {
      return NextResponse.json({ error: 'Max participants must be at least 1.' }, { status: 400 });
    }

    const thumbnailValidation = validateUploadFiles(thumbnailFiles, { maxFiles: 1 });
    const galleryValidation = validateUploadFiles(rawGalleryFiles, {
      maxFiles: MAX_EVENT_GALLERY_IMAGES,
    });
    const uploadIssues = [...thumbnailValidation.issues, ...galleryValidation.issues];
    if (uploadIssues.length > 0) {
      return buildUploadValidationResponse(uploadIssues);
    }

    const event = await prisma.event.create({
      data: buildEventData({
        title,
        description,
        dateTime,
        dateRanges,
        price: isPaid === 'true' ? price : '0',
        type,
        maxParticipants,
        agenda,
        hostId,
        locationId,
        venue,
        duration,
        locationLink,
        ageLimit,
        includes,
      }),
    });

    const uploadSummary = await uploadEventMedia({
      eventId: event.id,
      thumbnailFiles: thumbnailValidation.validFiles,
      galleryFiles: galleryValidation.validFiles,
    });

    await persistExternalImageUrls(event.id, formData.get('imageUrls'));

    if (uploadSummary.thumbnailUrl) {
      try {
        await prisma.event.update({
          where: { id: event.id },
          data: { thumbnailUrl: uploadSummary.thumbnailUrl } as any,
        });
      } catch (error) {
        console.error('Failed to set event thumbnail URL:', error);
      }
    }

    return NextResponse.json(
      {
        message:
          uploadSummary.failedFiles.length > 0
            ? 'Event created with upload warnings'
            : 'Event created successfully',
        warnings: uploadSummary.failedFiles.length > 0 ? ['Some images could not be uploaded.'] : [],
        uploadSummary: {
          attemptedThumbnail: thumbnailFiles.length,
          attemptedGallery: rawGalleryFiles.length,
          uploadedThumbnail: uploadSummary.thumbnailUrl ? 1 : 0,
          uploadedGallery: uploadSummary.uploadedImages.length,
          failedFiles: uploadSummary.failedFiles,
        },
        event: {
          id: event.id,
          title: event.title,
          description: event.description,
          price: event.price,
          thumbnailUrl: uploadSummary.thumbnailUrl,
          dateTime: event.dateTime,
          dateRanges: typeof (event as any).dateRanges !== 'undefined' ? (event as any).dateRanges : null,
        },
      },
      { status: uploadSummary.failedFiles.length > 0 ? 207 : 200 }
    );
  } catch (error) {
    console.error('Error creating event:', error);
    return NextResponse.json(
      {
        error: 'Failed to create event',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const formData = await request.formData();

    const id = formData.get('id') as string;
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
    const dateRanges = parseJsonArray(formData.get('dateRanges'));
    const includes = parseJsonArray(formData.get('includes'));
    const agenda = parseJsonArray(formData.get('agenda'));

    const rawThumbnail = formData.get('thumbnail') || formData.get('image');
    const thumbnailFiles = rawThumbnail instanceof File && rawThumbnail.size > 0 ? [rawThumbnail] : [];
    const rawGalleryFiles = [
      ...((formData.getAll('gallery') as File[]) || []),
      ...((formData.getAll('images') as File[]) || []),
    ].filter((file) => file instanceof File && file.size > 0);
    const removedImageIds = parseJsonArray(formData.get('removeImageIds')).filter(
      (value): value is string => typeof value === 'string'
    );

    if (!id || !title || !description || (!dateTime && dateRanges.length === 0) || !hostId || !countryId || !locationId) {
      return NextResponse.json(
        { error: 'ID, title, description, date, host, country, and location are required.' },
        { status: 400 }
      );
    }

    if (isPaid === 'true' && Number(price) < 0) {
      return NextResponse.json({ error: 'Price must be zero or greater.' }, { status: 400 });
    }

    if (Number(maxParticipants) < 1) {
      return NextResponse.json({ error: 'Max participants must be at least 1.' }, { status: 400 });
    }

    const thumbnailValidation = validateUploadFiles(thumbnailFiles, { maxFiles: 1 });
    const galleryValidation = validateUploadFiles(rawGalleryFiles, {
      maxFiles: MAX_EVENT_GALLERY_IMAGES,
    });
    const uploadIssues = [...thumbnailValidation.issues, ...galleryValidation.issues];
    if (uploadIssues.length > 0) {
      return buildUploadValidationResponse(uploadIssues);
    }

    const event = await prisma.event.update({
      where: { id: parseInt(id, 10) },
      data: buildEventData({
        title,
        description,
        dateTime,
        dateRanges,
        price: isPaid === 'true' ? price : '0',
        type,
        maxParticipants,
        agenda,
        hostId,
        locationId,
        venue,
        duration,
        locationLink,
        ageLimit,
        includes,
        paymentMethod,
      }),
    });

    if (removedImageIds.length > 0) {
      try {
        await prisma.media.deleteMany({
          where: {
            eventId: parseInt(id, 10),
            id: { in: removedImageIds },
          },
        });
      } catch (error) {
        console.error('Error deleting event images:', error);
      }
    }

    const uploadSummary = await uploadEventMedia({
      eventId: parseInt(id, 10),
      thumbnailFiles: thumbnailValidation.validFiles,
      galleryFiles: galleryValidation.validFiles,
    });

    await persistExternalImageUrls(event.id, formData.get('imageUrls'));

    if (uploadSummary.thumbnailUrl) {
      try {
        await prisma.event.update({
          where: { id: event.id },
          data: { thumbnailUrl: uploadSummary.thumbnailUrl } as any,
        });
      } catch (error) {
        console.error('Failed to set event thumbnail URL:', error);
      }
    }

    return NextResponse.json(
      {
        message:
          uploadSummary.failedFiles.length > 0
            ? 'Event updated with upload warnings'
            : 'Event updated successfully',
        warnings: uploadSummary.failedFiles.length > 0 ? ['Some images could not be uploaded.'] : [],
        uploadSummary: {
          attemptedThumbnail: thumbnailFiles.length,
          attemptedGallery: rawGalleryFiles.length,
          uploadedThumbnail: uploadSummary.thumbnailUrl ? 1 : 0,
          uploadedGallery: uploadSummary.uploadedImages.length,
          failedFiles: uploadSummary.failedFiles,
        },
        event: {
          id: event.id,
          title: event.title,
          description: event.description,
          price: event.price,
          newThumbnailUrl: uploadSummary.thumbnailUrl,
          dateTime: event.dateTime,
          dateRanges: typeof (event as any).dateRanges !== 'undefined' ? (event as any).dateRanges : null,
        },
      },
      { status: uploadSummary.failedFiles.length > 0 ? 207 : 200 }
    );
  } catch (error) {
    console.error('Error updating event:', error);
    return NextResponse.json(
      {
        error: 'Failed to update event',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
