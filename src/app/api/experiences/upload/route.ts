import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { uploadToGCS, STORAGE_FOLDERS } from '@/lib/storage';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  formatUploadSize,
  MAX_EXPERIENCE_GALLERY_IMAGES,
  MAX_UPLOAD_FILE_SIZE_BYTES,
  UploadValidationIssue,
  validateUploadFiles,
} from '@/lib/uploadValidation';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const THUMBNAIL_RULE = `Thumbnail must be JPG, PNG, WEBP, or GIF and smaller than ${formatUploadSize(MAX_UPLOAD_FILE_SIZE_BYTES)}.`;
const GALLERY_RULE = `Gallery accepts up to ${MAX_EXPERIENCE_GALLERY_IMAGES} images in JPG, PNG, WEBP, or GIF format, each under ${formatUploadSize(MAX_UPLOAD_FILE_SIZE_BYTES)}.`;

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

async function persistExternalImageUrls(experienceId: string, rawUrls: FormDataEntryValue | null) {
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
          experienceId,
        },
      });
    }
  } catch (error) {
    console.error('Error processing external experience image URLs:', error);
  }
}

async function uploadExperienceMedia(params: {
  experienceId: string;
  thumbnailFiles: File[];
  galleryFiles: File[];
}) {
  const { experienceId, thumbnailFiles, galleryFiles } = params;

  let thumbnailUrl = '';
  const uploadedImages: string[] = [];
  const failedFiles: UploadValidationIssue[] = [];

  if (thumbnailFiles[0]) {
    const file = thumbnailFiles[0];
    try {
      thumbnailUrl = await uploadToGCS(file, STORAGE_FOLDERS.EXPERIENCES);
      await prisma.media.create({
        data: {
          url: thumbnailUrl,
          type: 'IMAGE',
          experienceId,
        },
      });
    } catch (error) {
      console.error('Experience thumbnail upload failed:', error);
      failedFiles.push({
        fileName: file.name,
        reason: error instanceof Error ? error.message : 'Thumbnail upload failed.',
      });
    }
  }

  for (const file of galleryFiles) {
    try {
      const imageUrl = await uploadToGCS(file, STORAGE_FOLDERS.EXPERIENCES);
      uploadedImages.push(imageUrl);
      await prisma.media.create({
        data: {
          url: imageUrl,
          type: 'IMAGE',
          experienceId,
        },
      });
    } catch (error) {
      console.error('Experience gallery upload failed:', error);
      failedFiles.push({
        fileName: file.name,
        reason: error instanceof Error ? error.message : 'Gallery upload failed.',
      });
    }
  }

  return { thumbnailUrl, uploadedImages, failedFiles };
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const shortDescription = formData.get('shortDescription') as string;
    const price = formData.get('price') as string;
    const category = parseJsonArray(formData.get('category'));
    const language = formData.get('language') as string;
    const duration = formData.get('duration') as string;
    const maxParticipants = formData.get('maxParticipants') as string;
    const hostId = formData.get('hostId') as string;
    const countryId = formData.get('countryId') as string;
    const locationId = formData.get('locationId') as string;
    const userId = formData.get('userId') as string;
    const userRole = formData.get('userRole') as string;
    const status = formData.get('status') as string;
    const isDeactivated = formData.get('isDeactivated') === 'true';
    const includes = parseJsonArray(formData.get('includes'));
    const highlights = parseJsonArray(formData.get('highlights'));

    const thumbnailFile = formData.get('thumbnail');
    const thumbnailFiles = thumbnailFile instanceof File && thumbnailFile.size > 0 ? [thumbnailFile] : [];
    const rawGalleryFiles = (formData.getAll('images') as File[]).filter(
      (file) => file instanceof File && file.size > 0
    );

    if (!title || !description || !price || !hostId || !countryId || !locationId) {
      return NextResponse.json(
        { error: 'Title, description, price, hostId, countryId, and locationId are required.' },
        { status: 400 }
      );
    }

    if (Number(price) < 0) {
      return NextResponse.json({ error: 'Price must be zero or greater.' }, { status: 400 });
    }

    if (Number(maxParticipants) < 1) {
      return NextResponse.json({ error: 'Max participants must be at least 1.' }, { status: 400 });
    }

    const thumbnailValidation = validateUploadFiles(thumbnailFiles, { maxFiles: 1 });
    const galleryValidation = validateUploadFiles(rawGalleryFiles, {
      maxFiles: MAX_EXPERIENCE_GALLERY_IMAGES,
    });
    const uploadIssues = [...thumbnailValidation.issues, ...galleryValidation.issues];
    if (uploadIssues.length > 0) {
      return buildUploadValidationResponse(uploadIssues);
    }

    if (userRole && userId && userRole !== 'ADMIN') {
      if (userRole === 'COUNTRY_HEAD') {
        const country = await prisma.country.findFirst({ where: { countryHeadId: userId } });
        if (!country || country.id !== countryId) {
          return NextResponse.json(
            { error: 'You can only create experiences in your assigned country.' },
            { status: 403 }
          );
        }
      } else if (userRole === 'SUBLOCATION_PARTNER') {
        const location = await prisma.location.findFirst({ where: { locationHeadId: userId } });
        if (!location || location.id !== locationId) {
          return NextResponse.json(
            { error: 'You can only create experiences in your assigned location.' },
            { status: 403 }
          );
        }
      }
    }

    const experience = await prisma.experience.create({
      data: {
        title,
        description,
        shortDescription: shortDescription || description.substring(0, 100),
        price: parseFloat(price),
        category,
        language: language || 'English',
        duration: duration || '2 hours',
        maxParticipants: parseInt(maxParticipants, 10) || 10,
        includes,
        highlights,
        hostId,
        countryId,
        locationId,
        status: (status as any) || 'ACTIVE',
        isDeactivated,
      },
    });

    const uploadSummary = await uploadExperienceMedia({
      experienceId: experience.id,
      thumbnailFiles: thumbnailValidation.validFiles,
      galleryFiles: galleryValidation.validFiles,
    });

    await persistExternalImageUrls(experience.id, formData.get('imageUrls'));

    return NextResponse.json(
      {
        message:
          uploadSummary.failedFiles.length > 0
            ? 'Experience created with upload warnings'
            : 'Experience created successfully',
        warnings: uploadSummary.failedFiles.length > 0 ? ['Some images could not be uploaded.'] : [],
        uploadSummary: {
          attemptedThumbnail: thumbnailFiles.length,
          attemptedGallery: rawGalleryFiles.length,
          uploadedThumbnail: uploadSummary.thumbnailUrl ? 1 : 0,
          uploadedGallery: uploadSummary.uploadedImages.length,
          failedFiles: uploadSummary.failedFiles,
        },
        experience: {
          id: experience.id,
          title: experience.title,
          description: experience.description,
          price: experience.price,
          highlights: experience.highlights,
          thumbnail: uploadSummary.thumbnailUrl,
          images: uploadSummary.uploadedImages,
        },
      },
      { status: uploadSummary.failedFiles.length > 0 ? 207 : 200 }
    );
  } catch (error) {
    console.error('Error creating experience:', error);
    return NextResponse.json(
      {
        error: 'Failed to create experience',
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
    const shortDescription = formData.get('shortDescription') as string;
    const price = formData.get('price') as string;
    const language = formData.get('language') as string;
    const duration = formData.get('duration') as string;
    const categoryRaw = formData.get('category');
    const category = categoryRaw ? parseJsonArray(categoryRaw) : undefined;
    const maxParticipants = formData.get('maxParticipants') as string;
    const hostId = formData.get('hostId') as string;
    const countryId = formData.get('countryId') as string;
    const locationId = formData.get('locationId') as string;
    const status = formData.get('status') as string;
    const isDeactivatedStr = formData.get('isDeactivated') as string;
    const isDeactivated =
      isDeactivatedStr === 'true' ? true : isDeactivatedStr === 'false' ? false : undefined;
    const includes = parseJsonArray(formData.get('includes'));
    const highlights = parseJsonArray(formData.get('highlights'));

    const thumbnailFile = formData.get('thumbnail');
    const thumbnailFiles = thumbnailFile instanceof File && thumbnailFile.size > 0 ? [thumbnailFile] : [];
    const rawGalleryFiles = (formData.getAll('images') as File[]).filter(
      (file) => file instanceof File && file.size > 0
    );
    const existingImages = parseJsonArray(formData.get('existingImages')).filter(
      (value): value is string => typeof value === 'string'
    );
    const removedImageIds = parseJsonArray(formData.get('removeImageIds')).filter(
      (value): value is string => typeof value === 'string'
    );

    if (!id || !title || !description || !price || !hostId || !countryId || !locationId) {
      return NextResponse.json(
        { error: 'ID, title, description, price, hostId, countryId, and locationId are required.' },
        { status: 400 }
      );
    }

    if (Number(price) < 0) {
      return NextResponse.json({ error: 'Price must be zero or greater.' }, { status: 400 });
    }

    if (Number(maxParticipants) < 1) {
      return NextResponse.json({ error: 'Max participants must be at least 1.' }, { status: 400 });
    }

    const thumbnailValidation = validateUploadFiles(thumbnailFiles, { maxFiles: 1 });
    const galleryValidation = validateUploadFiles(rawGalleryFiles, {
      maxFiles: MAX_EXPERIENCE_GALLERY_IMAGES,
    });
    const uploadIssues = [...thumbnailValidation.issues, ...galleryValidation.issues];
    if (uploadIssues.length > 0) {
      return buildUploadValidationResponse(uploadIssues);
    }

    if (existingImages.length >= 0) {
      try {
        const currentMedia = await prisma.media.findMany({
          where: {
            experienceId: id,
            url: { not: { equals: '' } },
          },
          select: { id: true, url: true },
        });

        const currentExperience = await prisma.experience.findUnique({
          where: { id },
          select: { imageUrl: true },
        });

        const mediaThumbnailUrl = currentExperience?.imageUrl || '';
        const mediaToDelete = currentMedia.filter(
          (media) => !existingImages.includes(media.url) && media.url !== mediaThumbnailUrl
        );

        if (mediaToDelete.length > 0) {
          await prisma.media.deleteMany({
            where: {
              id: { in: mediaToDelete.map((media) => media.id) },
            },
          });
        }
      } catch (error) {
        console.error('Error deleting stale experience images:', error);
      }
    }

    if (removedImageIds.length > 0) {
      try {
        await prisma.media.deleteMany({
          where: {
            experienceId: id,
            id: { in: removedImageIds },
          },
        });
      } catch (error) {
        console.error('Error deleting experience images by ID:', error);
      }
    }

    const experience = await prisma.experience.update({
      where: { id },
      data: {
        title,
        description,
        shortDescription: shortDescription || description.substring(0, 100),
        price: parseFloat(price),
        category: Array.isArray(category) ? category : undefined,
        language: language || 'English',
        duration: duration || '2 hours',
        maxParticipants: parseInt(maxParticipants, 10) || 10,
        includes,
        highlights,
        hostId,
        countryId,
        locationId,
        status: (status as any) || undefined,
        isDeactivated,
      },
    });

    const uploadSummary = await uploadExperienceMedia({
      experienceId: id,
      thumbnailFiles: thumbnailValidation.validFiles,
      galleryFiles: galleryValidation.validFiles,
    });

    await persistExternalImageUrls(id, formData.get('imageUrls'));

    return NextResponse.json(
      {
        message:
          uploadSummary.failedFiles.length > 0
            ? 'Experience updated with upload warnings'
            : 'Experience updated successfully',
        warnings: uploadSummary.failedFiles.length > 0 ? ['Some images could not be uploaded.'] : [],
        uploadSummary: {
          attemptedThumbnail: thumbnailFiles.length,
          attemptedGallery: rawGalleryFiles.length,
          uploadedThumbnail: uploadSummary.thumbnailUrl ? 1 : 0,
          uploadedGallery: uploadSummary.uploadedImages.length,
          failedFiles: uploadSummary.failedFiles,
        },
        experience: {
          id: experience.id,
          title: experience.title,
          description: experience.description,
          price: experience.price,
          newThumbnail: uploadSummary.thumbnailUrl,
          newImages: uploadSummary.uploadedImages,
        },
      },
      { status: uploadSummary.failedFiles.length > 0 ? 207 : 200 }
    );
  } catch (error) {
    console.error('Error updating experience:', error);
    return NextResponse.json(
      {
        error: 'Failed to update experience',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
