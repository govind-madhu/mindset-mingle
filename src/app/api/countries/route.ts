import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const userRole = searchParams.get('userRole');
    const minimal = searchParams.get('minimal') === 'true'; // For dropdown usage

    // Build where clause based on user role
    let whereClause: any = {};

    // Only apply role-based filtering if userId and userRole are provided (admin pages)
    if (userId && userRole) {
      if (userRole === 'COUNTRY_HEAD' || userRole === 'SUBLOCATION_PARTNER') {
        // COUNTRY_HEAD/SUBLOCATION_PARTNER: Get their assigned country from User.locationCountryId
        const user = await prisma.user.findUnique({
          where: { id: userId },
          select: { locationCountryId: true },
        });
        
        if (user?.locationCountryId) {
          whereClause.id = user.locationCountryId;
        } else {
          // If no country assigned, return empty
          return NextResponse.json([]);
        }
      }
    }
    // If no userId/userRole provided (home page), show all countries

    // Fast path for dropdown/minimal data - only fetch id and name
    if (minimal) {
      const countries = await prisma.country.findMany({
        where: whereClause,
        select: {
          id: true,
          name: true,
        },
        orderBy: {
          name: 'asc',
        },
      });
      return NextResponse.json(countries);
    }

    // Full data path for display pages
    const countries = await prisma.country.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        imageUrl: true,
        flagUrl: true,
        tagline: true,
        code: true, 
        description: true,
        media: {
          where: {
            type: 'IMAGE',
          },
          select: {
            id: true,
            url: true,
            type: true,
          },
          take: 1,
        },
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
      take: userRole === 'COUNTRY_HEAD' ? undefined : 12, // No limit for COUNTRY_HEAD
    });

    const formattedCountries = countries.map(country => ({
      id: country.id,
      name: country.name,
      imageUrl: country.media[0]?.url || country.imageUrl, // Prioritize media over imageUrl
      flagUrl: country.flagUrl,
      tagline: country.tagline,
      code: country.code, 
      description: country.description,
      experienceCount: country._count.experiences,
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

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, imageUrl, code, countryHead } = body;
    
    console.log('🔍 Country creation request:', { name, imageUrl, code, countryHead });
    
    if (!name || typeof name !== 'string' || name.length < 2) {
      console.log('❌ Validation failed: name');
      return NextResponse.json({ error: 'Country name is required and must be at least 2 characters.' }, { status: 400 });
    }
    if (!code || typeof code !== 'string' || code.length < 2) {
      console.log('❌ Validation failed: code');
      return NextResponse.json({ error: 'Country code is required and must be at least 2 characters.' }, { status: 400 });
    }
    // Removed country head requirement - now optional
    
    console.log('🔍 Creating country in database...');
    const country = await prisma.country.create({
      data: {
        name,
        imageUrl: imageUrl || null,
        code,
        countryHeadId: countryHead || null, // Fixed: use countryHeadId instead of countryHead
      },
      select: {
        id: true,
        name: true,
        imageUrl: true,
        code: true,
        countryHeadId: true, // Fixed: use countryHeadId instead of countryHead
      },
    });
    
    console.log('✅ Country created successfully:', country);
    return NextResponse.json(country, { status: 201 });
  } catch (error) {
    console.error('❌ Error creating country:', error);
    return NextResponse.json({ error: 'Failed to create country' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, name, imageUrl, code } = body;
    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'Country id is required.' }, { status: 400 });
    }
    if (!name || typeof name !== 'string' || name.length < 2) {
      return NextResponse.json({ error: 'Country name is required and must be at least 2 characters.' }, { status: 400 });
    }
    if (!code || typeof code !== 'string' || code.length < 2) {
      return NextResponse.json({ error: 'Country code is required and must be at least 2 characters.' }, { status: 400 });
    }
    const country = await prisma.country.update({
      where: { id },
      data: {
        name,
        imageUrl: imageUrl || null,
        code,
      },
      select: {
        id: true,
        name: true,
        imageUrl: true,
        code: true,
      },
    });
    return NextResponse.json(country);
  } catch (error) {
    console.error('Error updating country:', error);
    return NextResponse.json({ error: 'Failed to update country' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const body = await request.json();
    const { id } = body;
    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'Country id is required.' }, { status: 400 });
    }
    await prisma.country.delete({ where: { id } });
    return NextResponse.json({ message: 'Country deleted successfully' }, { status: 200 });
  } catch (error) {
    console.error('Error deleting country:', error);
    return NextResponse.json({ error: 'Failed to delete country' }, { status: 500 });
  }
}