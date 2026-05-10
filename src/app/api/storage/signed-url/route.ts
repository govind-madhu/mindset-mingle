import { NextRequest, NextResponse } from 'next/server';
import { Storage } from '@google-cloud/storage';
import { randomUUID } from 'crypto';
import { getApiUser } from '@/lib/apiAuth';

export const dynamic = "force-dynamic";
export const runtime = 'nodejs';

const BUCKET_NAME = process.env.GCS_BUCKET_NAME || '';

/**
 * Get or create Storage instance
 */
function getStorage(): Storage {
  const serviceAccountKey = process.env.GCP_SERVICE_ACCOUNT_KEY;
  
  if (serviceAccountKey) {
    try {
      const credentials = JSON.parse(serviceAccountKey);
      return new Storage({
        projectId: process.env.GCP_PROJECT_ID,
        credentials,
      });
    } catch (err) {
      console.error('[GCS] Failed to parse GCP_SERVICE_ACCOUNT_KEY:', err);
      throw new Error('Invalid GCP_SERVICE_ACCOUNT_KEY format');
    }
  } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return new Storage({
      projectId: process.env.GCP_PROJECT_ID,
      keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    });
  } else {
    return new Storage({
      projectId: process.env.GCP_PROJECT_ID,
    });
  }
}

interface SignedUrlRequest {
  fileName: string;
  contentType: string;
  folder: string;
}

/**
 * POST - Generate signed URLs for direct browser uploads
 */
export async function POST(request: NextRequest) {
  try {
    // Require authentication
    const user = await getApiUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Authentication required' },
        { status: 401 }
      );
    }

    const body = await request.json() as { files: SignedUrlRequest[] };
    const { files } = body;

    if (!files || !Array.isArray(files) || files.length === 0) {
      return NextResponse.json({
        error: 'Files array is required'
      }, { status: 400 });
    }

    // Validate file count (max 10 files)
    if (files.length > 10) {
      return NextResponse.json({
        error: 'Maximum 10 files allowed per request'
      }, { status: 400 });
    }

    const storage = getStorage();
    const bucket = storage.bucket(BUCKET_NAME);

    const signedUrls = await Promise.all(
      files.map(async (file) => {
        // Generate unique filename
        const uniqueFileName = `${randomUUID()}-${file.fileName}`;
        const filePath = `${file.folder}/${uniqueFileName}`;
        
        const fileRef = bucket.file(filePath);

        // Generate signed URL for upload (valid for 15 minutes)
        const [url] = await fileRef.getSignedUrl({
          version: 'v4',
          action: 'write',
          expires: Date.now() + 15 * 60 * 1000, // 15 minutes
          contentType: file.contentType,
        });

        // Public URL after upload
        const publicUrl = `https://storage.googleapis.com/${BUCKET_NAME}/${filePath}`;

        return {
          uploadUrl: url,
          publicUrl,
          filePath,
          fileName: file.fileName,
        };
      })
    );

    return NextResponse.json({ signedUrls });
  } catch (error) {
    console.error('[Signed URL] Generation error:', error);
    return NextResponse.json({
      error: 'Failed to generate signed URLs',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
