import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { cookies } from 'next/headers';
export const dynamic = "force-dynamic";

const prisma = new PrismaClient();

export async function GET() {
  try {
    const cookieStore = cookies();
    const userCookie = cookieStore.get('user');
    if (!userCookie) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const user = JSON.parse(decodeURIComponent(userCookie.value));
    const userId = user.id;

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
    const cookieStore = cookies();
    const userCookie = cookieStore.get('user');
    if (!userCookie) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const user = JSON.parse(decodeURIComponent(userCookie.value));
    const userId = user.id;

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
    const cookieStore = cookies();
    const userCookie = cookieStore.get('user');
    if (!userCookie) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const user = JSON.parse(decodeURIComponent(userCookie.value));
    const userId = user.id;

    const { eventId } = await request.json();
    if (!eventId) return NextResponse.json({ error: 'Missing eventId' }, { status: 400 });

    await prisma.savedEvent.deleteMany({ where: { userId, eventId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to unsave event' }, { status: 500 });
  }
}