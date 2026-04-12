import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { uploadToCloudinary, CLOUDINARY_FOLDERS } from '@/lib/cloudinary';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
export const dynamic = "force-dynamic";

const prisma = new PrismaClient();

// Ensure Node.js runtime (not Edge) and detect serverless platform
export const runtime = 'nodejs';
// Treat common serverless providers as serverless (Netlify, Vercel, AWS, GCP, etc.)
const isServerless = Boolean(
  process.env.NETLIFY ||
  process.env.VERCEL ||
  process.env.AWS_REGION ||
  process.env.K_SERVICE ||          // Cloud Run
  process.env.FUNCTION_TARGET ||    // GCF
  process.env.NEXT_RUNTIME          // Next.js runtime hint
);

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
    // const experienceDate = formData.get('experienceDate') as string;
    const userId = formData.get('userId') as string;
    const userRole = formData.get('userRole') as string;
    const status = formData.get('status') as string;
    const isDeactivatedStr = formData.get('isDeactivated') as string;
    const isDeactivated = isDeactivatedStr === 'true';

    // Parse JSON fields
    // const requirements = JSON.parse(formData.get('requirements') as string || '[]');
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

    console.log('ðŸ” Creating experience with upload data:', {
      title,
      // requirements,
      includes,
      highlights,
      hasThumbnail: !!thumbnailFile,
      imageCount: imageFiles.length
    });

    if (!title || !description || !price || !hostId || !countryId || !locationId) {
      return NextResponse.json({
        error: 'Title, description, price, hostId, countryId, and locationId are required'
      }, { status: 400 });
    }

    // Role-based validation
    if (userRole && userId) {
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
      // else if (userRole === 'HOST') {
      //   if (hostId !== userId) {
      //     return NextResponse.json({ 
      //       error: 'You can only create experiences for yourself' 
      //     }, { status: 403 });
      //   }
      // }
    }

    // Create experience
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
        hostId,
        countryId,
        locationId,
        // experienceDate: experienceDate ? new Date(experienceDate) : null,
        // experienceDate: experienceDate ? new Date(experienceDate) : null,
        status: (status as any) || 'ACTIVE',
        isDeactivated: isDeactivated || false,
      },
    });

    // Ensure uploads directory exists (local only)
    const uploadsDir = path.join(process.cwd(), 'public/uploads');
    if (!isServerless) {
      try {
        await mkdir(uploadsDir, { recursive: true });
      } catch (error) {
        // Directory might already exist
      }
    }

    const uploadedImages: string[] = [];
    let thumbnailUrl = '';

    // Handle thumbnail upload (local) or upload/accept external URL (serverless)
    if (!isServerless && thumbnailFile && thumbnailFile instanceof File && thumbnailFile.size > 0) {
      const bytes = await thumbnailFile.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const filename = `thumb_${Date.now()}-${Math.random().toString(36).substring(2)}-${thumbnailFile.name}`;
      const filepath = path.join(uploadsDir, filename);
      await writeFile(filepath, buffer);
      thumbnailUrl = `/uploads/${filename}`;
      await prisma.media.create({ data: { url: thumbnailUrl, type: 'IMAGE', experienceId: experience.id } });
    } else if (isServerless) {
      let uploaded = false;
      // Prefer uploading the received File to Cloudinary when present
      if (thumbnailFile && thumbnailFile instanceof File && thumbnailFile.size > 0) {
        try {
          const secureUrl = await uploadToCloudinary(thumbnailFile as File, CLOUDINARY_FOLDERS.EXPERIENCES);
          thumbnailUrl = secureUrl;
          await prisma.media.create({ data: { url: thumbnailUrl, type: 'IMAGE', experienceId: experience.id } });
          uploaded = true;
        } catch (e) {
          console.error('Cloudinary thumbnail upload failed:', e);
        }
      }
      // Fallback: accept provided external URL
      if (!uploaded) {
        const providedThumb = (formData.get('thumbnailUrl') as string) || '';
        if (/^https?:\/\//.test(providedThumb)) {
          thumbnailUrl = providedThumb;
          await prisma.media.create({ data: { url: thumbnailUrl, type: 'IMAGE', experienceId: experience.id } });
        }
      }
    }

    // Handle additional images
    if (!isServerless) {
      for (const imageFile of imageFiles) {
        if (imageFile && imageFile instanceof File && imageFile.size > 0) {
          const bytes = await imageFile.arrayBuffer();
          const buffer = Buffer.from(bytes);
          const filename = `img_${Date.now()}-${Math.random().toString(36).substring(2)}-${imageFile.name}`;
          const filepath = path.join(uploadsDir, filename);
          await writeFile(filepath, buffer);
          const imageUrl = `/uploads/${filename}`;
          uploadedImages.push(imageUrl);
          await prisma.media.create({ data: { url: imageUrl, type: 'IMAGE', experienceId: experience.id } });
        }
      }
    } else {
      // Serverless: try uploading received Files to Cloudinary first
      if (imageFiles.length > 0) {
        for (const imageFile of imageFiles) {
          if (imageFile && imageFile instanceof File && imageFile.size > 0) {
            try {
              const secureUrl = await uploadToCloudinary(imageFile, CLOUDINARY_FOLDERS.EXPERIENCES);
              uploadedImages.push(secureUrl);
              await prisma.media.create({ data: { url: secureUrl, type: 'IMAGE', experienceId: experience.id } });
            } catch (e) {
              console.error('Cloudinary image upload failed:', e);
            }
          }
        }
      }
      // Fallback: accept provided external URLs
      try {
        const raw = formData.get('imageUrls') as string | null;
        const urls = raw ? JSON.parse(raw) : [];
        if (Array.isArray(urls)) {
          const validUrls = urls.filter((u: any) => typeof u === 'string' && /^https?:\/\//.test(u));
          for (const url of validUrls) {
            uploadedImages.push(url);
            await prisma.media.create({ data: { url, type: 'IMAGE', experienceId: experience.id } });
          }
        }
      } catch { }
    }

    console.log('âœ… Experience created with images:', {
      id: experience.id,
      title: experience.title,
      // requirements: experience.requirements,
      includes: experience.includes,
      thumbnailUrl,
      imagesUploaded: uploadedImages.length
    });

    return NextResponse.json({
      message: 'Experience created successfully',
      experience: {
        id: experience.id,
        title: experience.title,
        description: experience.description,
        price: experience.price,
        highlights: experience.highlights,
        thumbnail: thumbnailUrl,
        images: uploadedImages,
      }
    });
  } catch (error) {
    console.error('Error creating experience with upload:', error);
    return NextResponse.json({ error: 'Failed to create experience' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const formData = await request.formData();

    // Extract form fields
    const id = formData.get('id') as string;
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const shortDescription = formData.get('shortDescription') as string;
    const price = formData.get('price') as string;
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
    // const language = formData.get('language') as string;
    // const duration = formData.get('duration') as string;
    const maxParticipants = formData.get('maxParticipants') as string;
    const hostId = formData.get('hostId') as string;
    const countryId = formData.get('countryId') as string;
    const locationId = formData.get('locationId') as string;
    // const experienceDate = formData.get('experienceDate') as string;
    const status = formData.get('status') as string;
    const isDeactivatedStr = formData.get('isDeactivated') as string;
    let isDeactivated = undefined;
    if (isDeactivatedStr === 'true') isDeactivated = true;
    if (isDeactivatedStr === 'false') isDeactivated = false;

    // Parse JSON fields
    // const requirements = JSON.parse(formData.get('requirements') as string || '[]');
    const includesRaw = formData.get('includes');
    const includes = includesRaw !== null ? JSON.parse(includesRaw as string) : undefined;

    const highlightsRaw = formData.get('highlights');
    const highlights = highlightsRaw !== null ? JSON.parse(highlightsRaw as string) : undefined;


    // Will hold the current thumbnail (oldest media)
    let currentThumbnailId: string | null = null;

    // Get thumbnail and experience images
    const thumbnailFile = formData.get('thumbnail') as File;
    let imageFiles: File[] = [];
    try {
      imageFiles = (formData.getAll('images') as File[]).filter(f => f instanceof File && f.size > 0);
    } catch {
      imageFiles = [];
    }

    // List of existing gallery image URLs sent by client that should be preserved
    const existingImagesRaw = formData.get('existingImages');
    const existingImages: string[] | null = existingImagesRaw !== null ? (() => {
      try {
        const arr = JSON.parse(existingImagesRaw as string);
        return Array.isArray(arr) ? arr : [];
      } catch {
        return [];
      }
    })() : null;

    console.log('Updating experience with upload data:', {
      id,
      title,
      // requirements,
      includes,
      highlights,
      hasThumbnail: !!thumbnailFile,
      imageCount: imageFiles.length
    });
    if (!id || !title || !description || !price || !hostId || !countryId || !locationId) {
      return NextResponse.json({
        error: 'ID, title, description, price, hostId, countryId, and locationId are required'
      }, { status: 400 });
    }

    // Delete removed gallery images only if existingImages is provided. Preserve the current thumbnail (oldest media).
    if (existingImages !== null) {
      try {
        const existingMedia = await prisma.media.findMany({
          where: { experienceId: id, type: 'IMAGE' },
          select: { id: true, url: true, createdAt: true },
          orderBy: { createdAt: 'asc' },
        });
        if (existingMedia.length > 0) {
          currentThumbnailId = existingMedia[0].id;
        }
        const toDelete = existingMedia.filter((m) => m.id !== currentThumbnailId && !existingImages.includes(m.url));
        for (const media of toDelete) {
          await prisma.media.delete({ where: { id: media.id } });
        }
      } catch (err) {
        console.error('Error deleting removed images:', err);
      }
    }
    // Update experience
    const experience = await prisma.experience.update({
      where: { id }, // id is a string (cuid)
      data: {
        title,
        description,
        shortDescription: shortDescription || description.substring(0, 100),
        price: parseFloat(price),
        category,
        // language: language || 'English',
        // duration: duration || '2 hours',
        maxParticipants: maxParticipants ? parseInt(maxParticipants) : undefined,
        // requirements,
        includes,
        highlights,
        hostId,
        countryId,
        locationId,
        // experienceDate: experienceDate ? new Date(experienceDate) : null,
        // experienceDate: experienceDate ? new Date(experienceDate) : null,
        status: (status as any) || undefined,
        isDeactivated: isDeactivated !== undefined ? isDeactivated : undefined,
      },
    });

    // Ensure uploads directory exists (local only)
    const uploadsDir = path.join(process.cwd(), 'public/uploads');
    if (!isServerless) {
      try {
        await mkdir(uploadsDir, { recursive: true });
      } catch (error) {
        // Directory might already exist
      }
    }

    let thumbnailUrl = '';
    const uploadedImages: string[] = [];

    if (!isServerless && thumbnailFile && thumbnailFile.size > 0) {
      const bytes = await thumbnailFile.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const filename = `thumb_${Date.now()}-${Math.random().toString(36).substring(2)}-${thumbnailFile.name}`;
      const filepath = path.join(uploadsDir, filename);
      await writeFile(filepath, buffer);
      thumbnailUrl = `/uploads/${filename}`;
      await prisma.media.deleteMany({ where: { experienceId: id, url: { startsWith: '/uploads/thumb_' } } });
      await prisma.media.create({ data: { url: thumbnailUrl, type: 'IMAGE', experienceId: id } });
    } else if (isServerless) {
      let uploadedThumb = false;
      if (thumbnailFile && thumbnailFile.size > 0) {
        try {
          const secureUrl = await uploadToCloudinary(thumbnailFile as File, CLOUDINARY_FOLDERS.EXPERIENCES);
          thumbnailUrl = secureUrl;
          await prisma.media.deleteMany({ where: { experienceId: id, url: { startsWith: '/uploads/thumb_' } } });
          await prisma.media.create({ data: { url: thumbnailUrl, type: 'IMAGE', experienceId: id } });
          uploadedThumb = true;
        } catch (e) {
          console.error('Cloudinary thumbnail upload failed (experience update):', e);
        }
      }
      if (!uploadedThumb) {
        const providedThumb = (formData.get('thumbnailUrl') as string) || '';
        if (/^https?:\/\//.test(providedThumb)) {
          thumbnailUrl = providedThumb;
          await prisma.media.deleteMany({ where: { experienceId: id, url: { startsWith: '/uploads/thumb_' } } });
          await prisma.media.create({ data: { url: thumbnailUrl, type: 'IMAGE', experienceId: id } });
        }
      }
    }

    // Handle new additional images
    if (!isServerless && imageFiles.length > 0) {
      for (const imageFile of imageFiles) {
        if (imageFile && imageFile.size > 0) {
          const bytes = await imageFile.arrayBuffer();
          const buffer = Buffer.from(bytes);
          const filename = `img_${Date.now()}-${Math.random().toString(36).substring(2)}-${imageFile.name}`;
          const filepath = path.join(uploadsDir, filename);
          await writeFile(filepath, buffer);
          const imageUrl = `/uploads/${filename}`;
          uploadedImages.push(imageUrl);
          await prisma.media.create({ data: { url: imageUrl, type: 'IMAGE', experienceId: id } });
        }
      }
    } else if (isServerless) {
      // First, try uploading any provided Files to Cloudinary
      if (imageFiles.length > 0) {
        for (const imageFile of imageFiles) {
          if (imageFile && imageFile.size > 0) {
            try {
              const secureUrl = await uploadToCloudinary(imageFile as File, CLOUDINARY_FOLDERS.EXPERIENCES);
              uploadedImages.push(secureUrl);
              await prisma.media.create({ data: { url: secureUrl, type: 'IMAGE', experienceId: id } });
            } catch (e) {
              console.error('Cloudinary image upload failed (experience update):', e);
            }
          }
        }
      }
      // Fallback: accept provided external URLs for additional images
      try {
        const raw = formData.get('imageUrls') as string | null;
        const urls = raw ? JSON.parse(raw) : [];
        if (Array.isArray(urls)) {
          const validUrls = urls.filter((u: any) => typeof u === 'string' && /^https?:\/\//.test(u));
          for (const url of validUrls) {
            uploadedImages.push(url);
            await prisma.media.create({ data: { url, type: 'IMAGE', experienceId: id } });
          }
        }
      } catch { }
    }

    console.log('âœ… Experience updated with images:', {
      id: experience.id,
      title: experience.title,
      // requirements: experience.requirements,
      includes: experience.includes,
      newThumbnail: thumbnailUrl,
      newImagesUploaded: uploadedImages.length
    });

    return NextResponse.json({
      message: 'Experience updated successfully',
      experience: {
        id: experience.id,
        title: experience.title,
        description: experience.description,
        price: experience.price,
        newThumbnail: thumbnailUrl,
        newImages: uploadedImages,
      }
    });
  } catch (error) {
    console.error('Error updating experience with upload:', error);
    return NextResponse.json({ error: 'Failed to update experience' }, { status: 500 });
  }
}
