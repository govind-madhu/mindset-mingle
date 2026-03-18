import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '9', 10);
    const location = searchParams.get('location'); // Primary location filter
    const sublocation = searchParams.get('sublocation'); // Secondary location filter
    const includes = searchParams.get('includes');
    const category = searchParams.get('category');

    const where: any = {
      status: 'ACTIVE',
      isDeactivated: false,
    };

    // Primary location filter - filters by main location (Mumbai, Goa, etc.)
    if (location && location !== 'All') {
      where.OR = [
        { location: { name: { contains: location, mode: 'insensitive' } } },
        { country: { name: { contains: location, mode: 'insensitive' } } },
      ];
    }

    // Secondary location filter - for sub-locations within the primary location
    if (sublocation && sublocation !== 'All Locations') {
      // If primary location filter exists, we need to combine them
      if (where.OR) {
        where.AND = [
          { OR: where.OR },
          { location: { name: { contains: sublocation, mode: 'insensitive' } } }
        ];
        delete where.OR; // Remove OR since we're using AND now
      } else {
        where.location = { name: { contains: sublocation, mode: 'insensitive' } };
      }
    }

    // Includes filter (works with JSON column)
    if (includes && includes !== 'All') {
      const existingConditions = where.AND || [];
      where.AND = [
        ...existingConditions,
        {
          includes: {
            array_contains: [includes], // ✅ match if includes JSON array contains this string
          }
        }
      ];
      console.log('Filtering by includes:', includes);
    }
    
    // Category filter (works with string array)
    if (category && category !== 'All') {
      const existingConditions = where.AND || [];
      where.AND = [
        ...existingConditions,
        {
          category: {
            has: category, // ✅ match if category array contains this string
          }
        }
      ];
      console.log('Filtering by category:', category);
    }

    console.log('=== API FILTERING DEBUG ===');
    console.log('Location parameter received:', location);
    console.log('Location parameter type:', typeof location);
    console.log('Location parameter length:', location?.length || 'N/A');
    console.log('Sublocation parameter received:', sublocation);
    console.log('Includes parameter received:', includes);

    // Test query to see if Mumbai experiences exist at all
    if (location && location !== 'All') {
      console.log('✅ FILTERING BY LOCATION:', location);

      // Test query to check if any experiences exist for this location
      const testQuery = await prisma.experience.findMany({
        where: {
          OR: [
            { location: { name: { contains: location, mode: 'insensitive' } } },
            { country: { name: { contains: location, mode: 'insensitive' } } },
          ]
        },
        select: { id: true, title: true, location: { select: { name: true } }, country: { select: { name: true } } },
        take: 5
      });
      console.log(`Test query for "${location}" found ${testQuery.length} experiences:`, testQuery);

      // Additional test - check all experiences to see what locations exist
      const allLocations = await prisma.experience.findMany({
        select: { id: true, title: true, location: { select: { name: true } }, country: { select: { name: true } } },
        take: 10
      });
      console.log('Sample of all experiences in database:', allLocations);
    } else {
      console.log('❌ NO LOCATION FILTER - SHOWING ALL EXPERIENCES');
    }

    console.log('Final where clause:', JSON.stringify(where, null, 2));

    // Get total count for pagination with the same filters
    console.log('=== DATABASE QUERY ===');
    console.log('Querying with where clause:', JSON.stringify(where, null, 2));

    const total = await prisma.experience.count({ where });
    console.log('Total count result:', total);

    // Fetch paginated experiences
    console.log('Executing findMany query with pagination:', {
      skip: (page - 1) * limit,
      take: limit,
      page,
      limit
    });

    const experiences = await prisma.experience.findMany({
      where,
      include: {
        location: { select: { id: true, name: true } },
        country: { select: { id: true, name: true } },
        host: { select: { firstName: true, lastName: true } },
        media: { select: { url: true }, take: 1 },
        reviews: { select: { rating: true } },
      },
      orderBy: [
        { isFeatured: 'desc' }, // Featured items first
        { price: 'asc' },       // Then by price ascending
        { createdAt: 'desc' },  // Then by creation date
      ],
      skip: (page - 1) * limit,
      take: limit,
    });

    console.log('Raw experiences from database:', experiences.length);

    console.log('=== QUERY RESULTS ===');
    console.log('Total experiences found:', total);
    console.log('Raw experiences fetched:', experiences.length);
    console.log('Sample experience locations:', experiences.slice(0, 3).map(exp => ({
      id: exp.id,
      title: exp.title,
      location: exp.location?.name,
      country: exp.country?.name
    })));

    if (location && location !== 'All') {
      console.log(`✅ Successfully filtered to show only ${location} experiences`);
    } else {
      console.log('✅ Showing all experiences (no location filter)');
    }

    const formattedExperiences = experiences.map(exp => ({
      id: exp.id,
      title: exp.title,
      description: exp.shortDescription || exp.description,
      location: exp.location ? { id: exp.location.id, name: exp.location.name } : null,
      country: exp.country ? { id: exp.country.id, name: exp.country.name } : null,
      image: exp.media[0]?.url || exp.imageUrl || '/images/experiences/placeholder.jpg',
      host: {
        name: exp.host ? `${exp.host.firstName} ${exp.host.lastName}` : '',
      },
      rating: exp.reviews.length > 0
        ? exp.reviews.reduce((acc, r) => acc + r.rating, 0) / exp.reviews.length
        : 0,
      reviewCount: exp.reviews.length,
      price: exp.price,
      category: exp.category,
      includes: Array.isArray(exp.includes) ? exp.includes : [],
      isFeatured: exp.isFeatured || false, // Ensure boolean value
    }));

    return NextResponse.json({
      experiences: formattedExperiences,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Error fetching experiences for cards:', error);
    return NextResponse.json(
      { error: 'Failed to fetch experiences' },
      { status: 500 }
    );
  }
}