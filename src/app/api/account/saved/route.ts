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
      if (!userCookie) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      const user = JSON.parse(decodeURIComponent(userCookie.value));
      userId = user.id;
    }

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    const saved = await prisma.savedExperience.findMany({
      where: { userId },
      include: { experience: true },
    });

    return NextResponse.json(saved.map(s => s.experience));
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch saved experiences' }, { status: 500 });
  }
}

export async function POST(request: Request) {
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
      if (!userCookie) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      const user = JSON.parse(decodeURIComponent(userCookie.value));
      userId = user.id;
    }

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    const { experienceId } = await request.json();
    if (!experienceId) return NextResponse.json({ error: 'Missing experienceId' }, { status: 400 });

    // Prevent duplicates
    const existing = await prisma.savedExperience.findFirst({ where: { userId, experienceId } });
    if (existing) return NextResponse.json({ success: true });

    await prisma.savedExperience.create({ data: { userId, experienceId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to save experience' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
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
      if (!userCookie) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      const user = JSON.parse(decodeURIComponent(userCookie.value));
      userId = user.id;
    }

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    const { experienceId } = await request.json();
    if (!experienceId) return NextResponse.json({ error: 'Missing experienceId' }, { status: 400 });

    await prisma.savedExperience.deleteMany({ where: { userId, experienceId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to unsave experience' }, { status: 500 });
  }
} 