import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
export const dynamic = "force-dynamic";


export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    const folder = process.env.CLOUDINARY_FOLDER || 'mindset-mingle';
    const defaultEager = process.env.CLOUDINARY_EAGER || 'w_800,f_auto,q_auto|w_1600,f_auto,q_auto';

    const { searchParams } = new URL(request.url);
    const eager = (searchParams.get('eager') || defaultEager).trim();

    if (!cloudName) {
      return NextResponse.json({ error: 'Cloudinary cloud name not configured' }, { status: 500 });
    }

    // If API credentials are not configured, return error but don't crash
    // The client should fall back to unsigned uploads using CLOUDINARY_UPLOAD_PRESET
    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { error: 'Cloudinary API credentials not configured. Using unsigned uploads.' },
        { status: 503 }
      );
    }

    const timestamp = Math.floor(Date.now() / 1000).toString();
    // Include eager in signature. Params should be alphabetically ordered.
    const paramsToSign = `eager=${eager}&folder=${folder}&timestamp=${timestamp}`;
    const signature = createHash('sha1').update(paramsToSign + apiSecret).digest('hex');

    return NextResponse.json({
      cloudName,
      apiKey,
      folder,
      timestamp,
      eager,
      signature,
      endpoint: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    });
  } catch (e) {
    return NextResponse.json({ error: 'Failed to sign Cloudinary request' }, { status: 500 });
  }
}
