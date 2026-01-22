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

    const saved = await prisma.savedEvent.findMany({
      where: { userId },
      include: { event: true },
    });

    return NextResponse.json(saved.map(s => s.event));
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch saved events' }, { status: 500 });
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

    const { eventId } = await request.json();
    if (!eventId) return NextResponse.json({ error: 'Missing eventId' }, { status: 400 });

    // Prevent duplicates
    const existing = await prisma.savedEvent.findFirst({ where: { userId, eventId } });
    if (existing) return NextResponse.json({ success: true });

    await prisma.savedEvent.create({ data: { userId, eventId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to save event' }, { status: 500 });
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

    const { eventId } = await request.json();
    if (!eventId) return NextResponse.json({ error: 'Missing eventId' }, { status: 400 });

    await prisma.savedEvent.deleteMany({ where: { userId, eventId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to unsave event' }, { status: 500 });
  }
}