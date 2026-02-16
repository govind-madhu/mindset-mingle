import { NextRequest, NextResponse } from 'next/server';
import { uploadToCloudinary, CLOUDINARY_FOLDERS } from '@/lib/cloudinary';
import { cookies } from 'next/headers';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from "next-auth/next";
import { authOptions } from '@/lib/auth';

export const dynamic = "force-dynamic";
export const runtime = 'nodejs';

const prisma = new PrismaClient();

// File validation constants
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_FORMATS = ['image/jpeg', 'image/png', 'image/jpg'];

function validateFile(file: File): { valid: boolean; error?: string } {
  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: `File size (${(file.size / (1024 * 1024)).toFixed(1)}MB) must be under 5MB` };
  }

  // Check file format
  if (!ALLOWED_FORMATS.includes(file.type)) {
    return { valid: false, error: `File type "${file.type || 'unknown'}" is not supported. Only JPG and PNG formats are allowed` };
  }

  // Additional validation: check file name extension as backup
  const fileName = file.name.toLowerCase();
  const hasValidExtension = fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') || fileName.endsWith('.png');
  if (!hasValidExtension) {
    return { valid: false, error: 'File must have a .jpg, .jpeg, or .png extension' };
  }

  return { valid: true };
}

export async function POST(request: NextRequest) {
  try {
    console.log('[Profile Picture Upload] Starting upload process');
    
    // Authenticate user - try NextAuth first, then fallback to legacy
    const session = await getServerSession(authOptions);
    let userId = null;

    if (session?.user?.id) {
      userId = session.user.id;
    } else {
      // Fallback to legacy cookie authentication
      const cookieStore = cookies();
      const userCookie = cookieStore.get('user');
      if (!userCookie) {
        console.log('[Profile Picture Upload] No user cookie found');
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }

      try {
        const user = JSON.parse(decodeURIComponent(userCookie.value));
        userId = user.id;
      } catch {
        console.log('[Profile Picture Upload] Invalid user cookie');
        return NextResponse.json({ error: 'Invalid user cookie' }, { status: 400 });
      }
    }

    if (!userId) {
      console.log('[Profile Picture Upload] Missing userId');
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    console.log(`[Profile Picture Upload] Processing upload for user ${userId}`);

    // Parse form data
    const form = await request.formData();
    const image = form.get('profilePicture');

    if (!image || !(image instanceof File) || image.size === 0) {
      console.log('[Profile Picture Upload] No valid image file provided');
      return NextResponse.json({ error: 'No image file provided' }, { status: 400 });
    }

    console.log(`[Profile Picture Upload] File details: ${image.name}, ${image.type}, ${(image.size / (1024 * 1024)).toFixed(2)}MB`);

    // Validate file
    const validation = validateFile(image);
    if (!validation.valid) {
      console.log(`[Profile Picture Upload] Validation failed: ${validation.error}`);
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    console.log('[Profile Picture Upload] File validation passed, uploading to Cloudinary');

    // Upload to Cloudinary
    const profilePictureUrl = await uploadToCloudinary(image, CLOUDINARY_FOLDERS.USERS);
    
    console.log(`[Profile Picture Upload] Upload successful: ${profilePictureUrl}`);

    // Update user profile picture in database
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { profilePicture: profilePictureUrl },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        address: true,
        bio: true,
        profilePicture: true,
      },
    });

    console.log(`[Profile Picture Upload] Database updated successfully for user ${userId}`);

    return NextResponse.json({ 
      success: true,
      profilePicture: profilePictureUrl,
      user: updatedUser
    });

  } catch (err: any) {
    console.error('[Profile Picture Upload] Error:', err);
    return NextResponse.json({ 
      error: err?.message || 'Failed to upload profile picture' 
    }, { status: 500 });
  }
}