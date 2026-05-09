import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { uploadToGCS, STORAGE_FOLDERS } from '@/lib/storage';
export const dynamic = "force-dynamic";

// File size limits
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB per image
const MAX_FILE_SIZE_MB = 5;

const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const name = formData.get('name') as string;
    const code = formData.get('code') as string;
    const image = formData.get('image') as File;

    if (!name || !code) {
      return NextResponse.json({ error: 'Name and code are required' }, { status: 400 });
    }

    // Validate file size
    if (image && image.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: `Image size exceeds ${MAX_FILE_SIZE_MB}MB limit` }, { status: 400 });
    }

    let imageUrl = null;
    if (image && image.size > 0) {
      try {
        imageUrl = await uploadToGCS(image, STORAGE_FOLDERS.COUNTRIES);
      } catch (error) {
        console.error('Failed to upload country image:', error);
        return NextResponse.json({ error: 'Failed to upload image' }, { status: 500 });
      }
    }

    const country = await prisma.country.create({
      data: {
        name,
        code,
        imageUrl,
      },
    });

    return NextResponse.json(country);
  } catch (error) {
    console.error('Error creating country:', error);
    return NextResponse.json({ error: 'Failed to create country' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const formData = await request.formData();
    const id = formData.get('id') as string;
    const name = formData.get('name') as string;
    const code = formData.get('code') as string;
    const image = formData.get('image') as File;

    if (!id || !name || !code) {
      return NextResponse.json({ error: 'ID, name and code are required' }, { status: 400 });
    }

    // Validate file size
    if (image && image.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: `Image size exceeds ${MAX_FILE_SIZE_MB}MB limit` }, { status: 400 });
    }

    let imageUrl = undefined;
    if (image && image.size > 0) {
      try {
        imageUrl = await uploadToGCS(image, STORAGE_FOLDERS.COUNTRIES);
      } catch (error) {
        console.error('Failed to upload country image:', error);
        return NextResponse.json({ error: 'Failed to upload image' }, { status: 500 });
      }
    }

    const updateData: any = {
      name,
      code,
    };

    if (imageUrl !== undefined) {
      updateData.imageUrl = imageUrl;
    }

    const country = await prisma.country.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(country);
  } catch (error) {
    console.error('Error updating country:', error);
    return NextResponse.json({ error: 'Failed to update country' }, { status: 500 });
  }
} 