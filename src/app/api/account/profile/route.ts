// src/app/api/account/profile/route.ts
import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { cookies } from 'next/headers';
import { getServerSession } from "next-auth/next";
import { authOptions } from '@/lib/auth';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET() {
  try {
    // First, try to get user from NextAuth session
    const session = await getServerSession(authOptions);
    let userId = null;

    if (session?.user?.id) {
      userId = session.user.id;
    } else {
      // Fallback to legacy cookie authentication
      const cookieStore = cookies();
      const userCookie = cookieStore.get('user');
      if (!userCookie) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }
      
      try {
        const user = JSON.parse(decodeURIComponent(userCookie.value));
        userId = user.id;
      } catch {
        return NextResponse.json({ error: 'Invalid user cookie' }, { status: 400 });
      }
    }

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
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

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json(user);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch user' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    // First, try to get user from NextAuth session
    const session = await getServerSession(authOptions);
    let userId = null;

    if (session?.user?.id) {
      userId = session.user.id;
    } else {
      // Fallback to legacy cookie authentication
      const cookieStore = cookies();
      const userCookie = cookieStore.get('user');
      if (!userCookie) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }
      
      try {
        const user = JSON.parse(decodeURIComponent(userCookie.value));
        userId = user.id;
      } catch {
        return NextResponse.json({ error: 'Invalid user cookie' }, { status: 400 });
      }
    }

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    const body = await request.json();
    const { firstName, lastName, email, phone, address, bio, profilePicture } = body;

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        firstName,
        lastName,
        email,
        phone,
        address,
        bio,
        profilePicture,
      },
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

    return NextResponse.json(updatedUser);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}