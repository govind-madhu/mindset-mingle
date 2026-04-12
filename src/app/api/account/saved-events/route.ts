import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getServerSession } from "next-auth/next";
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
export const dynamic = "force-dynamic";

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
      include: { 
        event: {
          include: {
            location: { select: { name: true } },
            media: { select: { url: true }, take: 1 },
            bookings: {
              where: { 
                status: { in: ['PENDING', 'CONFIRMED', 'COMPLETED'] } 
              },
              select: { participants: true, status: true }
            }
          }
        } 
      },
    }) as any[];

    const formattedEvents = saved.map(s => {
      const event = s.event;
      const totalBooked = event.bookings.reduce((sum: number, b: any) => sum + (Number(b.participants) || 1), 0);
      const isFull = totalBooked >= event.maxParticipants;
      
      return {
        ...event,
        image: (event.media && event.media[0]?.url) || event.imageUrl || event.thumbnailUrl || '/images/placeholder-event.jpg',
        location: event.location ? { name: event.location.name } : null,
        totalBooked,
        isFull,
        slotsLeft: Math.max(0, event.maxParticipants - totalBooked)
      };
    });

    return NextResponse.json(formattedEvents);

    return NextResponse.json(formattedEvents);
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