import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { uploadToGCS, STORAGE_FOLDERS } from '@/lib/storage';
export const dynamic = "force-dynamic";

// File size limits
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB per image
const MAX_FILE_SIZE_MB = 5;

const prisma = new PrismaClient();

export async function GET() {
  return NextResponse.json({ message: 'Upload endpoint is working!' });
}

export async function POST(request: Request) {
  try {
    // Parse multipart form data
    const formData = await request.formData();
    const name = formData.get('name');
    const description = formData.get('description');
    const countryId = formData.get('countryId');
    const file = formData.get('image');
    
    if (!name || !countryId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Validate file size
    if (file && (file as File).size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: `Image size exceeds ${MAX_FILE_SIZE_MB}MB limit` }, { status: 400 });
    }

    // Get the first user with HOST role as locationHeadId (temporary solution)
    const hostUser = await prisma.user.findFirst({
      where: {
        role: {
          name: 'HOST'
        }
      }
    });

    if (!hostUser) {
      return NextResponse.json({ error: 'No host user found for location head' }, { status: 400 });
    }

    // Save location
    const location = await prisma.location.create({
      data: {
        name: String(name),
        description: String(description || ''),
        countryId: String(countryId),
        locationHeadId: hostUser.id,
      },
    });

    let imageUrl = null;
    
    // Save image to GCS if provided
    if (file && (file as File).size > 0) {
      try {
        imageUrl = await uploadToGCS(file as File, STORAGE_FOLDERS.LOCATIONS);
      } catch (error) {
        console.error('Failed to upload location image:', error);
        return NextResponse.json({ error: 'Failed to upload image' }, { status: 500 });
      }
    }

    // Save media record if image was uploaded
    if (imageUrl) {
      await prisma.media.create({
        data: {
          url: imageUrl,
          type: 'IMAGE',
          locationId: location.id,
        },
      });
    }

    return NextResponse.json({ 
      message: 'Location created successfully', 
      locationId: location.id,
      imageUrl 
    });
  } catch (error) {
    console.error('Error uploading location:', error);
    return NextResponse.json({ error: 'Failed to create location' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const formData = await request.formData();
    const id = formData.get('id');
    const name = formData.get('name');
    const description = formData.get('description');
    const countryId = formData.get('countryId');
    const file = formData.get('image');
    
    if (!id || !name || !countryId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Validate file size
    if (file && (file as File).size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: `Image size exceeds ${MAX_FILE_SIZE_MB}MB limit` }, { status: 400 });
    }

    // Update location
    const location = await prisma.location.update({
      where: { id: String(id) },
      data: {
        name: String(name),
        description: String(description || ''),
        countryId: String(countryId),
      },
    });

    let imageUrl = null;
    
    // Save image to GCS if provided
    if (file && (file as File).size > 0) {
      try {
        imageUrl = await uploadToGCS(file as File, STORAGE_FOLDERS.LOCATIONS);
      } catch (error) {
        console.error('Failed to upload location image:', error);
        return NextResponse.json({ error: 'Failed to upload image' }, { status: 500 });
      }
    }

    // Update or create media record if image was uploaded
    if (imageUrl) {
      const existingMedia = await prisma.media.findFirst({ 
        where: { locationId: String(id) } 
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
            locationId: String(id) 
          },
        });
      }
    }

    return NextResponse.json({ 
      message: 'Location updated successfully', 
      locationId: location.id,
      imageUrl 
    });
  } catch (error) {
    console.error('Error updating location:', error);
    return NextResponse.json({ error: 'Failed to update location' }, { status: 500 });
  }
} 