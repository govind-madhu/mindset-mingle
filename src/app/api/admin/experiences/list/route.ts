import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

// GET /api/admin/experiences/list
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const userRole = searchParams.get('userRole');

    // Keep this endpoint lightweight, but apply the same role-based
    // visibility rules as `/api/experiences` for admin pages.
    let whereClause: any = {};
    if (userId && userRole && userRole !== 'ADMIN') {
      if (userRole === 'COUNTRY_HEAD') {
        const country = await prisma.country.findFirst({
          where: { countryHeadId: userId },
          select: { id: true },
        });
        if (country) whereClause.countryId = country.id;
        else whereClause.id = '__nope__';
      } else if (userRole === 'SUBLOCATION_PARTNER') {
        const location = await prisma.location.findFirst({
          where: { locationHeadId: userId },
          select: { id: true },
        });
        if (location) whereClause.locationId = location.id;
        else whereClause.id = '__nope__';
      } else if (userRole === 'HOST') {
        whereClause.hostId = userId;
      }
    }

    const experiences = await prisma.experience.findMany({
      where: whereClause,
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