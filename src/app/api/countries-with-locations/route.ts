import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET() {
  try {
    const countries = await prisma.country.findMany({
      include: {
        locations: {
          include: {
            experiences: true,
            // highlights: true,
            media: true,
            locationHead: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
              },
            },
          },
        },
        experiences: true,
        media: true,
        countryHead: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
          },
        },
      },
    });
    return NextResponse.json({ countries });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch countries with locations', details: error }, { status: 500 });
  }
}
