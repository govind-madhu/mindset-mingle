import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const countries = await prisma.country.findMany({
      select: {
        id: true,
        name: true,
        // imageUrl: true,
        // flagUrl: true,
        // tagline: true,
        _count: {
          select: {
            experiences: true,
          },
        },
      },
      orderBy: {
        experiences: {
          _count: 'desc',
        },
      },
      take: 12,
    });


    const formattedCountries = countries.map(country => ({
      id: country.id,
      name: country.name,
      // imageUrl: country.imageUrl,
      // flagUrl: country.flagUrl,
      experienceCount: country._count.experiences,
      // tagline: country.tagline,
    }));

    return NextResponse.json(formattedCountries);
  } catch (error) {
    console.error('Error fetching countries:', error);
    return NextResponse.json(
      { error: 'Failed to fetch countries' },
      { status: 500 }
    );
  }
} 