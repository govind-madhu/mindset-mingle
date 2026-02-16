import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');
    const userId = searchParams.get('userId');
    const userRole = searchParams.get('userRole');

    // Build where clause based on user role and filters
    let whereClause: any = {};

    // Filter by role if specified
    if (role) {
      whereClause.role = {
        name: role
      };
    }

    // Role-based filtering
    if (userRole === 'COUNTRY_HEAD' && userId) {
      // COUNTRY_HEAD can see HOST users in their country
      const country = await prisma.country.findFirst({
        where: { countryHeadId: userId },
        select: { id: true }
      });
      if (country) {
        // Get locations in their country
        const locations = await prisma.location.findMany({
          where: { countryId: country.id },
          select: { locationHeadId: true }
        });
        const locationHeadIds = locations.map(loc => loc.locationHeadId);
        
        whereClause.OR = [
          { role: { name: 'HOST' } },
          { id: { in: locationHeadIds } } // SUBLOCATION_PARTNER users in their country
        ];
      }
    } else if (userRole === 'SUBLOCATION_PARTNER' && userId) {
      // SUBLOCATION_PARTNER can see HOST users
      whereClause.role = {
        name: 'HOST'
      };
    } else if (userRole === 'HOST' && userId) {
      // HOST can only see themselves
      whereClause.id = userId;
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        firstName: 'asc',
      },
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
} 