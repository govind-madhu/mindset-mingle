import { NextRequest, NextResponse } from 'next/server';
import { uploadToGCS, STORAGE_FOLDERS } from '@/lib/storage';
export const dynamic = "force-dynamic";

// Ensure Node.js runtime
export const runtime = 'nodejs';

// File size limits
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB per image
const MAX_FILE_SIZE_MB = 5;

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const image = form.get('image');

    if (!image || !(image instanceof File) || image.size === 0) {
      return NextResponse.json({ error: 'No image file provided' }, { status: 400 });
    }

    // Validate file size
    if (image.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: `Image size exceeds ${MAX_FILE_SIZE_MB}MB limit` }, { status: 400 });
    }

    const url = await uploadToGCS(image, STORAGE_FOLDERS.USERS);
    return NextResponse.json({ url });
  } catch (err: any) {
    console.error('[Users Upload] Error:', err);
    return NextResponse.json({ error: err?.message || 'Failed to upload image' }, { status: 500 });
  }
}
