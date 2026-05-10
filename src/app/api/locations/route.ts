import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getApiUser } from '@/lib/apiAuth';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const userRole = searchParams.get('userRole');
    const countryId = searchParams.get('countryId');

    // Build where clause based on user role and filters
    let whereClause: any = {};

    // Filter by country if specified
    if (countryId) {
      whereClause.countryId = countryId;
    }

    // Only apply role-based filtering if userId and userRole are provided (admin pages)
    if (userId && userRole) {
      if (userRole === 'SUBLOCATION_PARTNER') {
        // SUBLOCATION_PARTNER can only see their assigned location
        whereClause.locationHeadId = userId;
      } else if (userRole === 'COUNTRY_HEAD') {
        // COUNTRY_HEAD can see all locations in their country
        const country = await prisma.country.findFirst({
          where: { countryHeadId: userId },
          select: { id: true }
        });
        if (country) {
          whereClause.countryId = country.id;
        }
      }
    }
    // If no userId/userRole provided (home page), show all locations

    const locations = await prisma.location.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        description: true,
        countryId: true,
        createdAt: true,
        updatedAt: true,
        country: {
          select: {
            id: true,
            name: true,
          },
        },
        experiences: {
          select: {
            id: true,
            title: true,
          },
        },
        media: {
          select: {
            url: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    // Format for frontend
    const formatted = locations.map(loc => ({
      id: loc.id,
      name: loc.name,
      description: loc.description,
      image: loc.media?.[0]?.url || '', // Use first media url as image
      countryId: loc.countryId,
      countryName: loc.country?.name || '',
      experiences: loc.experiences || [],
      createdAt: loc.createdAt,
      updatedAt: loc.updatedAt,
    }));
    return NextResponse.json(formatted);
  } catch (error) {
    console.error('Error fetching locations:', error);
    return NextResponse.json({ error: 'Failed to fetch locations' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    // Require admin authentication
    const user = await getApiUser(request);
    if (!user || !['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Forbidden', message: 'Admin access required' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, description, countryId, imageUrl } = body;

    if (!name || !countryId) {
      return NextResponse.json({ error: 'Name and countryId are required' }, { status: 400 });
    }

    // Create location
    const location = await prisma.location.create({
      data: {
        name,
        description: description || '',
        countryId,
        // Initially unassigned; can be assigned later to a SUBLOCATION_PARTNER
        locationHeadId: null as unknown as string,
      },
    });

    // Create media record if imageUrl is provided
    if (imageUrl) {
      await prisma.media.create({
        data: {
          url: imageUrl,
          type: 'IMAGE',
          locationId: location.id,
        },
      });
    }

    return NextResponse.json({ 
      message: 'Location created successfully', 
      location: {
        id: location.id,
        name: location.name,
        description: location.description,
        countryId: location.countryId
      }
    });
  } catch (error) {
    console.error('Error creating location:', error);
    return NextResponse.json({ error: 'Failed to create location' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Require admin authentication
    const user = await getApiUser(request);
    if (!user || !['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Forbidden', message: 'Admin access required' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id, name, description, countryId, imageUrl } = body;

    if (!id || !name || !countryId) {
      return NextResponse.json({ error: 'ID, name and countryId are required' }, { status: 400 });
    }

    // Update location
    const location = await prisma.location.update({
      where: { id },
      data: {
        name,
        description: description || '',
        countryId,
      },
    });

    // Update or create media record if imageUrl is provided
    if (imageUrl) {
      const existingMedia = await prisma.media.findFirst({
        where: { locationId: id }
      });

      if (existingMedia) {
        await prisma.media.update({
          where: { id: existingMedia.id },
          data: { url: imageUrl, type: 'IMAGE' },
        });
      } else {
        await prisma.media.create({
          data: {
            url: imageUrl,
            type: 'IMAGE',
            locationId: id,
          },
        });
      }
    }

    return NextResponse.json({ 
      message: 'Location updated successfully', 
      location: {
        id: location.id,
        name: location.name,
        description: location.description,
        countryId: location.countryId
      }
    });
  } catch (error) {
    console.error('Error updating location:', error);
    return NextResponse.json({ error: 'Failed to update location' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Require admin authentication
    const user = await getApiUser(request);
    if (!user || !['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Forbidden', message: 'Admin access required' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Location ID is required' }, { status: 400 });
    }

    // Delete associated media first
    await prisma.media.deleteMany({
      where: { locationId: id }
    });

    // Delete the location
    await prisma.location.delete({
      where: { id }
    });

    return NextResponse.json({ message: 'Location deleted successfully' });
  } catch (error) {
    console.error('Error deleting location:', error);
    return NextResponse.json({ error: 'Failed to delete location' }, { status: 500 });
  }
}
