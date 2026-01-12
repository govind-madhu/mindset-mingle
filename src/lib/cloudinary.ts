import { createHash } from 'crypto';

/**
 * Shared Cloudinary upload utility for consistent image storage across the app
 * Supports both unsigned and signed uploads with automatic fallback
 */
export async function uploadToCloudinary(file: File, folder?: string): Promise<string> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD;
  const unsignedPreset = process.env.CLOUDINARY_UNSIGNED_PRESET || process.env.CLOUDINARY_UPLOAD_PRESET;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const uploadFolder = folder || process.env.CLOUDINARY_FOLDER || 'mindset-mingle';

  console.log('Cloudinary config:', {
    cloudName: cloudName ? 'SET' : 'MISSING',
    unsignedPreset: unsignedPreset ? 'SET' : 'MISSING',
    apiKey: apiKey ? 'SET' : 'MISSING',
    apiSecret: apiSecret ? 'SET' : 'MISSING',
    folder: uploadFolder
  });

  if (!cloudName) {
    throw new Error('Missing CLOUDINARY_CLOUD_NAME (or NEXT_PUBLIC_CLOUDINARY_CLOUD)');
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

  // Try unsigned upload first if preset is available
  if (unsignedPreset) {
    try {
      const form = new FormData();
      form.append('upload_preset', unsignedPreset);
      form.append('folder', uploadFolder);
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
          folder: uploadFolder
        });
        
        // If upload preset not found, try to fall back to signed upload
        if (data?.error?.message?.includes('Upload preset not found') && apiKey && apiSecret) {
          console.log('Falling back to signed upload due to missing preset...');
          // Fall through to signed upload below
        } else {
          throw new Error(data?.error?.message || `Cloudinary upload failed: ${res.status} ${res.statusText}`);
        }
      } else {
        return data.secure_url as string;
      }
    } catch (error) {
      console.error('Unsigned upload error, trying signed upload:', error);
      // Fall through to signed upload
    }
  }

  // Signed upload fallback
  if (!apiKey || !apiSecret) {
    throw new Error('Missing Cloudinary credentials. Set CLOUDINARY_UNSIGNED_PRESET or CLOUDINARY_API_KEY/SECRET.');
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const paramsToSign = `folder=${uploadFolder}&timestamp=${timestamp}`;
  const signature = createHash('sha1').update(paramsToSign + apiSecret).digest('hex');

  const form = new FormData();
  form.append('file', file);
  form.append('folder', uploadFolder);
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
      folder: uploadFolder
    });
    throw new Error(data?.error?.message || `Cloudinary upload failed: ${res.status} ${res.statusText}`);
  }
  
  return data.secure_url as string;
}

/**
 * Generate a unique filename for uploads
 */
export function generateUploadFilename(prefix: string, originalName: string): string {
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substring(2, 15);
  const extension = originalName.split('.').pop() || 'jpg';
  return `${prefix}_${timestamp}-${randomId}.${extension}`;
}

/**
 * Cloudinary folder constants for organization
 */
export const CLOUDINARY_FOLDERS = {
  COUNTRIES: 'countries',
  LOCATIONS: 'locations', 
  EVENTS: 'events',
  EXPERIENCES: 'experiences',
  USERS: 'users',
  GENERAL: 'general'
} as const;