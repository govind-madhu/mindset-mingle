import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { createHash } from 'crypto';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

// Ensure Node.js runtime (not Edge) and detect serverless platform
export const runtime = 'nodejs';
const isServerless = Boolean(
  process.env.NETLIFY ||
  process.env.VERCEL ||
  process.env.AWS_REGION ||
  process.env.K_SERVICE ||
  process.env.FUNCTION_TARGET ||
  process.env.NEXT_RUNTIME
);

// Upload a File to Cloudinary and return the secure_url.
// Supports unsigned uploads via CLOUDINARY_UNSIGNED_PRESET or CLOUDINARY_UPLOAD_PRESET,
// with signed fallback using CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.
async function uploadToCloudinary(file: File): Promise<string> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD;
  const unsignedPreset = process.env.CLOUDINARY_UNSIGNED_PRESET || process.env.CLOUDINARY_UPLOAD_PRESET;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const folder = process.env.CLOUDINARY_FOLDER || 'mindset-mingle';

  console.log('Cloudinary config:', {
    cloudName: cloudName ? 'SET' : 'MISSING',
    unsignedPreset: unsignedPreset ? 'SET' : 'MISSING',
    apiKey: apiKey ? 'SET' : 'MISSING',
    apiSecret: apiSecret ? 'SET' : 'MISSING',
    folder: folder
  });

  if (!cloudName) {
    throw new Error('Missing CLOUDINARY_CLOUD_NAME (or NEXT_PUBLIC_CLOUDINARY_CLOUD)');
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

  if (unsignedPreset) {
    const form = new FormData();
    form.append('upload_preset', unsignedPreset);
    form.append('folder', folder);
    form.append('file', file);
    const res = await fetch(endpoint, { method: 'POST', body: form });
    const data = await res.json();
    if (!res.ok) {
      console.error('Cloudinary unsigned upload failed:', {
        status: res.status,
        statusText: res.statusText,
        error: data,
        preset: unsignedPreset,
        cloudName: cloudName,
        folder: folder
      });
      
      // If upload preset not found, try to fall back to signed upload if credentials are available
      if (data?.error?.message?.includes('Upload preset not found') && apiKey && apiSecret) {
        console.log('Falling back to signed upload due to missing preset...');
        // Fall through to signed upload below
      } else {
        throw new Error(data?.error?.message || `Cloudinary upload failed: ${res.status} ${res.statusText}`);
      }
    } else {
      return data.secure_url as string;
    }
  }

  if (!apiKey || !apiSecret) {
    throw new Error('Missing Cloudinary credentials. Set CLOUDINARY_UNSIGNED_PRESET or CLOUDINARY_API_KEY/SECRET.');
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = createHash('sha1').update(paramsToSign + apiSecret).digest('hex');

  const form = new FormData();
  form.append('file', file);
  form.append('folder', folder);
  form.append('timestamp', timestamp);
  form.append('api_key', apiKey);
  form.append('signature', signature);

  const res = await fetch(endpoint, { method: 'POST', body: form });
  const data = await res.json();
  if (!res.ok) {
    console.error('Cloudinary signed upload failed:', {
      status: res.status,
      statusText: res.statusText,
      error: data,
      cloudName: cloudName,
      folder: folder
    });
    throw new Error(data?.error?.message || `Cloudinary upload failed: ${res.status} ${res.statusText}`);
  }
  return data.secure_url as string;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    
  // Extract form fields
  const title = formData.get('title') as string;
  const description = formData.get('description') as string;
  const dateTime = formData.get('dateTime') as string;
  // Accept dateRanges as JSON string (array of {start, end} or dates)
  let dateRanges: any = null;
  const dateRangesRaw = formData.get('dateRanges');
  if (dateRangesRaw) {
    try {
      dateRanges = JSON.parse(dateRangesRaw as string);
    } catch (e) {
      dateRanges = null;
    }
  }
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

    
  // Parse JSON fields
  const agenda = JSON.parse(formData.get('agenda') as string || '[]');
    
  // Get images: thumbnail (preferred) or legacy 'image', and optional gallery/images files
  const thumbnailFile = (formData.get('thumbnail') as File) || (formData.get('image') as File);
  const galleryFiles = [
    ...((formData.getAll('gallery') as File[]) || []),
    ...((formData.getAll('images') as File[]) || []),
  ].filter((f) => f && typeof (f as any).arrayBuffer === 'function' && (f as File).size > 0);

    console.log('🔍 Creating event with upload data:', {
      title,
      type,
      agenda,
      hasImage: !!thumbnailFile,
      isPaid: isPaid === 'true',
      userId,
      userRole
    });

    if (!title || !description || (!dateTime && !dateRanges) || !hostId || !locationId) {
      return NextResponse.json({ 
        error: 'Title, description, (dateTime or dateRanges), hostId, and locationId are required' 
      }, { status: 400 });
    }

    // Role-based validation (skip for ADMIN users)
    // if (userRole && userId && userRole !== 'ADMIN') {
    //   if (userRole === 'COUNTRY_HEAD') {
    //     const country = await prisma.country.findFirst({
    //       where: { countryHeadId: userId }
    //     });
    //     if (!country || (country.id !== countryId)) {
    //       return NextResponse.json({ 
    //         error: 'You can only create events in your assigned country' 
    //       }, { status: 403 });
    //     }
    //   } else if (userRole === 'SUBLOCATION_PARTNER') {
    //     const location = await prisma.location.findFirst({
    //       where: { locationHeadId: userId }
    //     });
    //     if (!location || (location.id !== locationId)) {
    //       return NextResponse.json({ 
    //         error: 'You can only create events in your assigned location' 
    //       }, { status: 403 });
    //     }
    //   } else if (userRole === 'HOST') {
    //     if (hostId !== userId) {
    //       return NextResponse.json({ 
    //         error: 'You can only create events for yourself' 
    //       }, { status: 403 });
    //     }
    //   }
    // }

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
    };
    if (dateRanges && Array.isArray(dateRanges) && dateRanges.length > 0) {
      eventData.dateRanges = dateRanges;
      // Optionally set dateTime to first start for legacy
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
    console.log('Creating event with data:', eventData);

    // Try to create event with error handling for ID issues
    let event;
    try {
      event = await prisma.event.create({ data: eventData });
    } catch (createError) {
      console.error('Event creation failed:', createError);
      // If it's an ID constraint issue, try to fix the sequence
      if (createError instanceof Error && createError.message.includes('constraint violation on the fields: (`id`)')) {
        // Get the current max ID and try to reset the sequence
        const maxEvent = await prisma.event.findFirst({
          orderBy: { id: 'desc' },
          select: { id: true }
        });
        let nextId = 1;
        if (typeof maxEvent?.id === 'number') {
          nextId = maxEvent.id + 1;
        } else if (typeof maxEvent?.id === 'string') {
          nextId = parseInt(maxEvent.id, 10) + 1;
        }
        try {
          await prisma.$executeRaw`SELECT setval(pg_get_serial_sequence('"Event"', 'id'), ${nextId}, false);`;
          event = await prisma.event.create({ data: eventData });
        } catch (sequenceError) {
          console.error('Sequence fix failed:', sequenceError);
          throw createError;
        }
      } else {
        throw createError;
      }
    }
    let imageUrl = '';

    if (!isServerless) {
      // Local/dev: save to disk
      const uploadsDir = path.join(process.cwd(), 'public/uploads');
      try { await mkdir(uploadsDir, { recursive: true }); } catch {}
      if (thumbnailFile && (thumbnailFile as File).size > 0) {
        const bytes = await (thumbnailFile as File).arrayBuffer();
        const buffer = Buffer.from(bytes);
        const filename = `thumb_${Date.now()}-${Math.random().toString(36).substring(2)}-${(thumbnailFile as File).name}`;
        const filepath = path.join(uploadsDir, filename);
        await writeFile(filepath, buffer);
        imageUrl = `/uploads/${filename}`;
        // Only create Media record, don't update Event.thumbnailUrl
        try { await prisma.media.create({ data: { url: imageUrl, type: 'IMAGE', eventId: event.id } }); } catch {}
      }
      // Save gallery images to disk
      if (galleryFiles && galleryFiles.length > 0) {
        for (const file of galleryFiles) {
          try {
            const bytes = await file.arrayBuffer();
            const buffer = Buffer.from(bytes);
            const filename = `event_gallery_${Date.now()}-${Math.random().toString(36).substring(2)}-${(file as File).name}`;
            const filepath = path.join(uploadsDir, filename);
            await writeFile(filepath, buffer);
            const url = `/uploads/${filename}`;
            await prisma.media.create({ data: { url, type: 'IMAGE', eventId: event.id } });
          } catch (e) {
            console.error('Failed to save gallery image locally:', e);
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
            await prisma.media.create({ data: { url, type: 'IMAGE', eventId: event.id } });
          }
        }
      } catch {}
    } else {
      // Serverless: upload to Cloudinary or accept provided URL
      let uploaded = false;
      if (thumbnailFile && (thumbnailFile as File).size > 0) {
        try {
          const secureUrl = await uploadToCloudinary(thumbnailFile as File);
          imageUrl = secureUrl;
          // Only create Media record, don't update Event.thumbnailUrl
          try { await prisma.media.create({ data: { url: imageUrl, type: 'IMAGE', eventId: event.id } }); } catch {}
          uploaded = true;
        } catch (e) {
          console.error('Cloudinary image upload failed (event create):', e);
        }
      }
      // Upload gallery images to Cloudinary
      if (galleryFiles && galleryFiles.length > 0) {
        for (const file of galleryFiles) {
          try {
            const secureUrl = await uploadToCloudinary(file as File);
            await prisma.media.create({ data: { url: secureUrl, type: 'IMAGE', eventId: event.id } });
          } catch (e) {
            console.error('Cloudinary gallery upload failed (event create):', e);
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
            await prisma.media.create({ data: { url, type: 'IMAGE', eventId: event.id } });
          }
        }
      } catch {}
      if (!uploaded) {
        const provided = (formData.get('imageUrl') as string) || '';
        if (/^https?:\/\//.test(provided)) {
          imageUrl = provided;
          // Only create Media record for external URLs, don't update Event.thumbnailUrl
          try { await prisma.media.create({ data: { url: imageUrl, type: 'IMAGE', eventId: event.id } }); } catch {}
        }
      }
    }

    console.log('✅ Event created with image:', {
      id: event.id,
      title: event.title,
      agenda: event.agenda,
      imageUrl,
      price: event.price,
      isPaid: isPaid === 'true'
    });

    // Persist the primary image URL into Event.thumbnailUrl as the canonical thumbnail
    try {
      if (imageUrl) {
        event = await prisma.event.update({
          where: { id: event.id },
          data: { thumbnailUrl: imageUrl } as any,
        });
      }
    } catch (e) {
      console.error('Failed to set thumbnailUrl on create:', e);
    }

    return NextResponse.json({ 
      message: 'Event created successfully', 
      event: {
        id: event.id,
        title: event.title,
        description: event.description,
        price: event.price,
        thumbnailUrl: imageUrl,
        dateTime: event.dateTime,
  dateRanges: typeof (event as any)["dateRanges"] !== "undefined" ? (event as any)["dateRanges"] : null,
      }
    });
  } catch (error) {
    console.error('Error creating event with upload:', error);
    console.error('Full error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    return NextResponse.json({ 
      error: 'Failed to create event',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const formData = await request.formData();
    
  // Extract form fields
  const id = formData.get('id') as string;
  const title = formData.get('title') as string;
  const description = formData.get('description') as string;
  const dateTime = formData.get('dateTime') as string;
  // Accept dateRanges as JSON string (array of {start, end} or dates)
  let dateRanges: any = null;
  const dateRangesRaw = formData.get('dateRanges');
  if (dateRangesRaw) {
    try {
      dateRanges = JSON.parse(dateRangesRaw as string);
    } catch (e) {
      dateRanges = null;
    }
  }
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

  // Parse JSON fields
  const agenda = JSON.parse(formData.get('agenda') as string || '[]');

  // Get images: thumbnail (preferred) or legacy 'image', and optional gallery/images files
  const thumbnailFile = (formData.get('thumbnail') as File) || (formData.get('image') as File);
  const galleryFiles = [
    ...((formData.getAll('gallery') as File[]) || []),
    ...((formData.getAll('images') as File[]) || []),
  ].filter((f) => f && typeof (f as any).arrayBuffer === 'function' && (f as File).size > 0);
  // Images to keep (URLs) when updating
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

  // Parse removed image URLs
  const removedImageUrls: string[] = (() => {
    try {
      const raw = formData.get('removeImages') as string | null;
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((s: any) => typeof s === 'string') : [];
    } catch {
      return [];
    }
  })();

    console.log('🔍 Updating event with upload data:', {
      id,
      title,
      type,
      agenda,
      hasImage: !!thumbnailFile,
      isPaid: isPaid === 'true',
      existingImages: existingImages.length,
      removedImageIds: removedImageIds.length,
      removedImageUrls: removedImageUrls.length,
      galleryFiles: galleryFiles.length
    });

    if (!id || !title || !description || (!dateTime && !dateRanges) || !hostId || !countryId || !locationId) {
      return NextResponse.json({ 
        error: 'ID, title, description, (dateTime or dateRanges), hostId, countryId, and locationId are required' 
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
    if (dateRanges && Array.isArray(dateRanges) && dateRanges.length > 0) {
      eventData.dateRanges = dateRanges;
      // Optionally set dateTime to first start for legacy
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
    const event = await prisma.event.update({
      where: { id: parseInt(id, 10) },
      data: eventData,
    });

    let imageUrl = '';

    if (!isServerless) {
      // Local/dev: save to disk
      const uploadsDir = path.join(process.cwd(), 'public/uploads');
      try { await mkdir(uploadsDir, { recursive: true }); } catch {}
      if (thumbnailFile && (thumbnailFile as File).size > 0) {
        const bytes = await (thumbnailFile as File).arrayBuffer();
        const buffer = Buffer.from(bytes);
        const filename = `thumb_${Date.now()}-${Math.random().toString(36).substring(2)}-${(thumbnailFile as File).name}`;
        const filepath = path.join(uploadsDir, filename);
        await writeFile(filepath, buffer);
        imageUrl = `/uploads/${filename}`;
        // Only create Media record, don't update Event.thumbnailUrl
        try { await prisma.media.create({ data: { url: imageUrl, type: 'IMAGE', eventId: parseInt(id, 10) } }); } catch {}
      }
      // Manage event images (deletions and preservations)
      try {
        // 1. Get current event data including thumbnail
        const current = await prisma.event.findUnique({ 
          where: { id: parseInt(id, 10) },
          include: {
            media: {
              where: { type: 'IMAGE' },
              select: { id: true, url: true }
            }
          }
        });

        // 2. Create a set of URLs we want to keep
        const urlsToKeep = new Set(
          existingImages
            .filter((url): url is string => typeof url === 'string' && url.length > 0)
        );
        
        // Add current thumbnail if it exists
        if ((current as any)?.thumbnailUrl) {
          urlsToKeep.add((current as any).thumbnailUrl as string);
        }

        // 3. Process IDs to remove (ensure they're all strings/numbers)
        const idsToRemove = new Set(
          removedImageIds.filter((id): id is string => 
            typeof id === 'string' && id.length > 0
          )
        );

        // 4. Find media entries to delete
        const mediaToDelete = await prisma.media.findMany({
          where: {
            eventId: parseInt(id, 10),
            type: 'IMAGE',
            AND: [
              // Don't delete the current thumbnail
              ...(((current as any)?.thumbnailUrl)
                ? [{ url: { not: (current as any).thumbnailUrl as string } }]
                : []
              ),
              {
                OR: [
                  // Delete by ID if in removedImageIds
                  ...(idsToRemove.size > 0 
                    ? [{ id: { in: Array.from(idsToRemove) } }]
                    : []
                  ),
                  // Delete if URL not in urlsToKeep
                  ...(urlsToKeep.size > 0
                    ? [{ url: { notIn: Array.from(urlsToKeep) } }]
                    : []
                  )
                ]
              }
            ]
          },
          select: { id: true }
        });

        // 5. Delete the identified media entries
        if (mediaToDelete.length > 0) {
          await prisma.media.deleteMany({
            where: {
              id: { in: mediaToDelete.map(m => m.id) }
            }
          });
        }

        console.log('Image management complete:', {
          keptUrls: urlsToKeep.size,
          deletedIds: mediaToDelete.length,
          thumbnailPreserved: (current as any)?.thumbnailUrl
        });

      } catch (err) {
        console.error('Error managing event images:', err);
      }
      // Save gallery images to disk
      if (galleryFiles && galleryFiles.length > 0) {
        for (const file of galleryFiles) {
          try {
            const bytes = await file.arrayBuffer();
            const buffer = Buffer.from(bytes);
            const filename = `event_gallery_${Date.now()}-${Math.random().toString(36).substring(2)}-${(file as File).name}`;
            const filepath = path.join(uploadsDir, filename);
            await writeFile(filepath, buffer);
            const url = `/uploads/${filename}`;
            await prisma.media.create({ data: { url, type: 'IMAGE', eventId: parseInt(id, 10) } });
          } catch (e) {
            console.error('Failed to save gallery image locally (update):', e);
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
            await prisma.media.create({ data: { url, type: 'IMAGE', eventId: parseInt(id, 10) } });
          }
        }
      } catch {}
    } else {
      // Serverless: upload to Cloudinary or accept provided URL
      let uploaded = false;
      if (thumbnailFile && (thumbnailFile as File).size > 0) {
        try {
          const secureUrl = await uploadToCloudinary(thumbnailFile as File);
          imageUrl = secureUrl;
          // Only create Media record, don't update Event.thumbnailUrl
          uploaded = true;
        } catch (e) {
          console.error('Cloudinary image upload failed (event update):', e);
        }
      }
      // Manage event images in Cloudinary mode
      try {
        // 1. Get current event data including thumbnail
        const current = await prisma.event.findUnique({ 
          where: { id: parseInt(id, 10) },
          include: {
            media: {
              where: { type: 'IMAGE' },
              select: { id: true, url: true }
            }
          }
        });

        // 2. Create a set of URLs we want to keep
        const urlsToKeep = new Set(
          existingImages
            .filter((url): url is string => typeof url === 'string' && url.length > 0)
        );
        
        // Add current thumbnail if it exists
        if ((current as any)?.thumbnailUrl) {
          urlsToKeep.add((current as any).thumbnailUrl as string);
        }

        // 3. Process IDs to remove (ensure they're all strings/numbers)
        const idsToRemove = new Set(
          removedImageIds.filter((id): id is string => 
            typeof id === 'string' && id.length > 0
          )
        );

        // 4. Find media entries to delete
        const mediaToDelete = await prisma.media.findMany({
          where: {
            eventId: parseInt(id, 10),
            type: 'IMAGE',
            AND: [
              // Don't delete the current thumbnail
              ...(((current as any)?.thumbnailUrl)
                ? [{ url: { not: (current as any).thumbnailUrl as string } }]
                : []
              ),
              {
                OR: [
                  // Delete by ID if in removedImageIds
                  ...(idsToRemove.size > 0 
                    ? [{ id: { in: Array.from(idsToRemove) } }]
                    : []
                  ),
                  // Delete if URL not in urlsToKeep
                  ...(urlsToKeep.size > 0
                    ? [{ url: { notIn: Array.from(urlsToKeep) } }]
                    : []
                  )
                ]
              }
            ]
          },
          select: { id: true }
        });

        // 5. Delete the identified media entries
        if (mediaToDelete.length > 0) {
          await prisma.media.deleteMany({
            where: {
              id: { in: mediaToDelete.map(m => m.id) }
            }
          });
        }

        console.log('Image management complete (Cloudinary):', {
          keptUrls: urlsToKeep.size,
          deletedIds: mediaToDelete.length,
          thumbnailPreserved: (current as any)?.thumbnailUrl
        });
      } catch (err) {
        console.error('Error deleting removed images (event update - Cloudinary):', err);
      }

      // Upload gallery images to Cloudinary
      if (galleryFiles && galleryFiles.length > 0) {
        for (const file of galleryFiles) {
          try {
            const secureUrl = await uploadToCloudinary(file as File);
            await prisma.media.create({ data: { url: secureUrl, type: 'IMAGE', eventId: parseInt(id, 10) } });
          } catch (e) {
            console.error('Cloudinary gallery upload failed (event update):', e);
          }
        }
      }
      if (!uploaded) {
        const provided = (formData.get('imageUrl') as string) || '';
        if (/^https?:\/\//.test(provided)) {
          imageUrl = provided;
          // Only create Media record for external URLs, don't update Event.thumbnailUrl
        }
      }
    }

    console.log('✅ Event updated with image:', {
      id: event.id,
      title: event.title,
      agenda: event.agenda,
      newImageUrl: imageUrl,
      price: event.price,
      isPaid: isPaid === 'true'
    });

    // Persist the updated image URL into Event.thumbnailUrl when provided
    try {
      if (imageUrl) {
        await prisma.event.update({
          where: { id: event.id },
          data: { thumbnailUrl: imageUrl } as any,
        });
      }
    } catch (e) {
      console.error('Failed to set thumbnailUrl on update:', e);
    }

    return NextResponse.json({ 
      message: 'Event updated successfully', 
      event: {
        id: event.id,
        title: event.title,
        description: event.description,
        price: event.price,
        newThumbnailUrl: imageUrl,
        dateTime: event.dateTime,
  dateRanges: typeof (event as any)["dateRanges"] !== "undefined" ? (event as any)["dateRanges"] : null,
      }
    });
  } catch (error) {
    console.error('Error updating event with upload:', error);
    return NextResponse.json({ error: 'Failed to update event' }, { status: 500 });
  }
}
