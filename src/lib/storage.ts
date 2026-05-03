import { Storage, Bucket } from '@google-cloud/storage';
import { Readable } from 'stream';
import fs from 'fs';
import path from 'path';

/**
 * Google Cloud Storage utility for image uploads
 * Official implementation following Google Cloud best practices
 * @see https://cloud.google.com/storage/docs/uploading-objects
 */

// Storage configuration
const GCS_CONFIG = {
  projectId: process.env.GCP_PROJECT_ID,
} as const;

const BUCKET_NAME = process.env.GCS_BUCKET_NAME || '';

function resolveServiceAccountCredentials(rawValue: string) {
  const trimmed = rawValue.trim();

  if (!trimmed) {
    throw new Error('Empty GCP_SERVICE_ACCOUNT_KEY value');
  }

  if (trimmed.startsWith('{')) {
    return JSON.parse(trimmed);
  }

  if (/^[A-Za-z]:[\\/]/.test(trimmed) || trimmed.startsWith('/') || trimmed.startsWith('.')) {
    const resolvedPath = path.resolve(trimmed);
    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`Service account file not found at ${resolvedPath}`);
    }

    const fileContents = fs.readFileSync(resolvedPath, 'utf8').trim();
    return JSON.parse(fileContents);
  }

  try {
    const decoded = Buffer.from(trimmed, 'base64').toString('utf8').trim();
    if (decoded.startsWith('{')) {
      return JSON.parse(decoded);
    }
  } catch (decodeError) {
    console.warn('[GCS] Base64 decode attempt failed for service account key:', decodeError);
  }

  throw new Error(
    'Unsupported GCP_SERVICE_ACCOUNT_KEY format. Provide raw JSON, base64 JSON, or a file path.'
  );
}

// Initialize Storage client (singleton pattern)
let storageInstance: Storage | null = null;
let bucketInstance: Bucket | null = null;

/**
 * Get or create Storage instance
 * Handles authentication automatically:
 * - In Vercel/serverless: Uses GCP_SERVICE_ACCOUNT_KEY (JSON string)
 * - In local dev: Uses GOOGLE_APPLICATION_CREDENTIALS file
 * - In Cloud Run/GCF: Uses Application Default Credentials (ADC)
 */
function getStorage(): Storage {
  if (!storageInstance) {
    // Check for service account JSON in environment variable (Vercel)
    const serviceAccountKey = process.env.GCP_SERVICE_ACCOUNT_KEY;
    
    if (serviceAccountKey) {
      try {
        const credentials = resolveServiceAccountCredentials(serviceAccountKey);
        console.log('[GCS] Using service account from environment variable');
        storageInstance = new Storage({
          projectId: GCS_CONFIG.projectId,
          credentials,
        });
      } catch (err) {
        console.error('[GCS] Failed to parse GCP_SERVICE_ACCOUNT_KEY:', err);
        if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
          console.log('[GCS] Falling back to GOOGLE_APPLICATION_CREDENTIALS file');
          storageInstance = new Storage({
            projectId: GCS_CONFIG.projectId,
            keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
          });
        } else {
          throw new Error('Invalid GCP_SERVICE_ACCOUNT_KEY format');
        }
      }
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      // Local development with key file
      console.log('[GCS] Using service account key file (local)');
      storageInstance = new Storage({
        projectId: GCS_CONFIG.projectId,
        keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
      });
    } else {
      // Cloud Run/Cloud Functions with ADC
      console.log('[GCS] Using Application Default Credentials');
      storageInstance = new Storage({
        projectId: GCS_CONFIG.projectId,
      });
    }
  }
  return storageInstance;
}

/**
 * Get or create Bucket instance
 */
function getBucket(): Bucket {
  if (!bucketInstance) {
    if (!BUCKET_NAME) {
      throw new Error('GCS_BUCKET_NAME environment variable is not configured');
    }
    const storage = getStorage();
    bucketInstance = storage.bucket(BUCKET_NAME);
  }
  return bucketInstance;
}

/**
 * Upload a file buffer to Google Cloud Storage
 * @param file - The file to upload (File API object)
 * @param folder - Optional folder/prefix for organization
 * @returns Promise<string> - The public URL of the uploaded file
 */
export async function uploadToGCS(file: File, folder?: string): Promise<string> {
  try {
    // Validate inputs
    if (!file || !file.size) {
      throw new Error('Invalid file: File is empty or undefined');
    }

    // Get bucket
    const bucket = getBucket();
    
    // Generate unique filename with sanitization
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 15);
    const sanitizedOriginalName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const extension = sanitizedOriginalName.split('.').pop() || 'jpg';
    const folderPrefix = folder ? `${folder}/` : 'general/';
    const fileName = `${folderPrefix}${timestamp}-${randomId}.${extension}`;
    
    console.log('[GCS] Starting upload:', {
      fileName,
      size: file.size,
      type: file.type,
      bucket: BUCKET_NAME,
    });

    // Convert File to Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    // Create file reference
    const blob = bucket.file(fileName);
    
    // Upload with proper options (official method)
    await blob.save(buffer, {
      contentType: file.type || 'application/octet-stream',
      metadata: {
        cacheControl: 'public, max-age=31536000', // 1 year cache for static assets
        metadata: {
          uploadedAt: new Date().toISOString(),
          originalName: file.name,
        },
      },
      resumable: false, // For files < 10MB, non-resumable is faster
      validation: 'md5', // Ensure data integrity
    });
    
    // Note: With uniform bucket-level access, we don't call makePublic() on individual files
    // The bucket should be made public at the bucket level via IAM policies
    // See: https://cloud.google.com/storage/docs/access-control/making-data-public#buckets
    
    // Generate public URL
    const publicUrl = `https://storage.googleapis.com/${BUCKET_NAME}/${fileName}`;
    
    console.log('[GCS] Upload successful:', {
      fileName,
      publicUrl,
      size: buffer.length,
    });
    
    return publicUrl;
  } catch (error) {
    console.error('[GCS] Upload failed:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      file: file?.name,
      size: file?.size,
    });
    
    // Re-throw with context
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to upload to Google Cloud Storage: ${errorMessage}`);
  }
}

/**
 * Upload a buffer directly to GCS (for cases where you already have buffer data)
 * @param buffer - The buffer to upload
 * @param fileName - The destination file name
 * @param contentType - MIME type of the file
 * @returns Promise<string> - The public URL of the uploaded file
 */
export async function uploadBufferToGCS(
  buffer: Buffer,
  fileName: string,
  contentType: string = 'application/octet-stream'
): Promise<string> {
  try {
    if (!buffer || buffer.length === 0) {
      throw new Error('Invalid buffer: Buffer is empty or undefined');
    }

    const bucket = getBucket();
    const blob = bucket.file(fileName);
    
    console.log('[GCS] Uploading buffer:', {
      fileName,
      size: buffer.length,
      contentType,
    });

    await blob.save(buffer, {
      contentType,
      metadata: {
        cacheControl: 'public, max-age=31536000',
      },
      resumable: false,
      validation: 'md5',
    });
    
    // Note: With uniform bucket-level access, files inherit bucket's public access
    
    const publicUrl = `https://storage.googleapis.com/${BUCKET_NAME}/${fileName}`;
    
    console.log('[GCS] Buffer upload successful:', publicUrl);
    
    return publicUrl;
  } catch (error) {
    console.error('[GCS] Buffer upload failed:', error);
    throw new Error(`Failed to upload buffer to GCS: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Delete a file from Google Cloud Storage
 * @param fileUrl - The public URL or file path
 * @returns Promise<void>
 */
export async function deleteFromGCS(fileUrl: string): Promise<void> {
  try {
    const bucket = getBucket();
    
    // Extract filename from URL if full URL provided
    let fileName = fileUrl;
    if (fileUrl.includes('storage.googleapis.com')) {
      const urlParts = fileUrl.split(`${BUCKET_NAME}/`);
      fileName = urlParts[1] || fileUrl;
    }
    
    const file = bucket.file(fileName);
    await file.delete();
    
    console.log('[GCS] File deleted:', fileName);
  } catch (error) {
    console.error('[GCS] Delete failed:', error);
    throw new Error(`Failed to delete from GCS: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Generate a unique filename for uploads
 * @param prefix - Prefix for the filename
 * @param originalName - Original file name
 * @returns string - Generated filename
 */
export function generateUploadFilename(prefix: string, originalName: string): string {
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substring(2, 15);
  const sanitizedName = originalName.replace(/[^a-zA-Z0-9.-]/g, '_');
  const extension = sanitizedName.split('.').pop() || 'jpg';
  return `${prefix}_${timestamp}-${randomId}.${extension}`;
}

/**
 * Check if GCS is properly configured
 * @returns boolean - True if GCS is configured
 */
export function isGCSConfigured(): boolean {
  const hasCredentials = Boolean(
    process.env.GCP_SERVICE_ACCOUNT_KEY || // Raw JSON, base64, or path
    process.env.K_SERVICE || // Cloud Run (uses ADC)
    process.env.FUNCTION_TARGET || // Cloud Functions (uses ADC)
    process.env.GOOGLE_APPLICATION_CREDENTIALS // Local (uses key file)
  );
  
  return Boolean(BUCKET_NAME && process.env.GCP_PROJECT_ID && hasCredentials);
}

/**
 * Folder constants for organization
 * Consistent with previous Cloudinary structure
 */
export const STORAGE_FOLDERS = {
  COUNTRIES: 'countries',
  LOCATIONS: 'locations', 
  EVENTS: 'events',
  EXPERIENCES: 'experiences',
  USERS: 'users',
  GENERAL: 'general',
} as const;

/**
 * For backward compatibility with old Cloudinary code
 * @deprecated Use uploadToGCS instead
 */
export const uploadToCloudinary = uploadToGCS;
export const CLOUDINARY_FOLDERS = STORAGE_FOLDERS;
