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
    const cookieStore = cookies();
    const userCookie = cookieStore.get('user');
    if (!userCookie) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const user = JSON.parse(decodeURIComponent(userCookie.value));
    const userId = user.id;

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
    const cookieStore = cookies();
    const userCookie = cookieStore.get('user');
    if (!userCookie) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const user = JSON.parse(decodeURIComponent(userCookie.value));
    const userId = user.id;

    const { experienceId } = await request.json();
    if (!experienceId) return NextResponse.json({ error: 'Missing experienceId' }, { status: 400 });

    await prisma.savedExperience.deleteMany({ where: { userId, experienceId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to unsave experience' }, { status: 500 });
  }
} 