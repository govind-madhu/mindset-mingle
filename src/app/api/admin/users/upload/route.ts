import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
export const dynamic = "force-dynamic";


// Ensure Node.js runtime
export const runtime = 'nodejs';

async function uploadToCloudinary(file: File): Promise<string> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD;
  const unsignedPreset = process.env.CLOUDINARY_UNSIGNED_PRESET || process.env.CLOUDINARY_UPLOAD_PRESET;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const folder = process.env.CLOUDINARY_FOLDER || 'mindset-mingle/users';

  if (!cloudName) {
    throw new Error('Missing CLOUDINARY_CLOUD_NAME environment variable');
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
      const message = data?.error?.message || 'Cloudinary upload failed';
      throw new Error(message);
    }
    return data.secure_url as string;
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
    const message = data?.error?.message || 'Cloudinary upload failed';
    throw new Error(message);
  }
  return data.secure_url as string;
}

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const image = form.get('image');

    if (!image || !(image instanceof File) || image.size === 0) {
      return NextResponse.json({ error: 'No image file provided' }, { status: 400 });
    }

    const url = await uploadToCloudinary(image);
    return NextResponse.json({ url });
  } catch (err: any) {
    console.error('[Users Upload] Error:', err);
    return NextResponse.json({ error: err?.message || 'Failed to upload image' }, { status: 500 });
  }
}
