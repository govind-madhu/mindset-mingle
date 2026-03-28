import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getServerSession } from "next-auth/next";
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    let userId = null;

    if (session?.user?.id) {
      userId = session.user.id;
    } else {
      const cookieStore = cookies();
      const userCookie = cookieStore.get('user');
      if (!userCookie) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      const user = JSON.parse(decodeURIComponent(userCookie.value));
      userId = user.id;
    }

    if (!userId) return NextResponse.json({ error: 'Missing userId' }, { status: 400 });

    const saved = await prisma.savedExperience.findMany({
      where: { userId },
      include: { 
        experience: {
          include: {
            location: { select: { name: true } },
            country: { select: { name: true } },
            media: { select: { url: true }, take: 1 },
            host: { select: { firstName: true, lastName: true } },
            reviews: { select: { rating: true } },
            bookings: {
              where: { 
                status: { in: ['PENDING', 'CONFIRMED', 'COMPLETED'] } 
              },
              select: { participants: true, status: true }
            }
          }
        } 
      },
    });

    const formattedExperiences = saved.map(s => {
      const exp = s.experience;
      return {
        ...exp,
        image: exp.media[0]?.url || exp.imageUrl || '/images/experiences/placeholder.jpg',
        location: exp.location ? { name: exp.location.name } : null,
        country: exp.country ? { name: exp.country.name } : null,
        rating: exp.reviews.length > 0
          ? exp.reviews.reduce((acc, r) => acc + r.rating, 0) / exp.reviews.length
          : 0,
        reviewCount: exp.reviews.length,
      };
    });

    return NextResponse.json(formattedExperiences);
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