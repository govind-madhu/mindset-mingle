import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const prisma = new PrismaClient();

async function getAuthenticatedUserId(request: NextRequest) {
  // Try NextAuth session first
  const session = await getServerSession(authOptions);
  if (session?.user?.id) {
    return session.user.id;
  }

  // Fallback to cookie
  const cookieHeader = request.headers.get('cookie') || '';
  const userCookie = cookieHeader.split('; ').find(c => c.startsWith('user='));
  if (userCookie) {
    try {
      const userData = JSON.parse(decodeURIComponent(userCookie.split('=')[1]));
      return userData?.id || null;
    } catch {
      return null;
    }
  }

  return null;
}

export async function PUT(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId(request);
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { phone } = body;

    if (!phone) {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    // Validate international phone number format
    // Accepts: +[country code][number] with 7-15 digits total
    // Examples: +919876543210, +14155552671, +447911123456
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    const phoneRegex = /^\+?[1-9]\d{6,14}$/;
    
    if (!phoneRegex.test(cleanPhone)) {
      return NextResponse.json({ 
        error: 'Invalid phone number format. Please include country code (e.g., +919876543210)' 
      }, { status: 400 });
    }

    // Ensure phone starts with + for international format
    const formattedPhone = cleanPhone.startsWith('+') ? cleanPhone : `+${cleanPhone}`;

    // Update user's phone number
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { phone: formattedPhone },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
      }
    });

    return NextResponse.json({ 
      success: true,
      message: 'Phone number updated successfully',
      user: updatedUser
    }, { status: 200 });

  } catch (error: any) {
    console.error('Error updating phone number:', error);
    return NextResponse.json({ 
      error: 'Failed to update phone number',
      details: error.message 
    }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}
