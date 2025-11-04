import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

// GET /api/admin/experiences/list
export async function GET() {
  try {
    const experiences = await prisma.experience.findMany({
      select: {
        id: true,
        title: true,
        country: {
          select: {
            name: true,
          },
        },
        location: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        title: 'asc',
      },
    });

    return NextResponse.json(experiences);
  } catch (error) {
    console.error('Error fetching experiences list:', error);
    // Return empty array instead of error to prevent frontend issues
    return NextResponse.json([]);
  }
} 