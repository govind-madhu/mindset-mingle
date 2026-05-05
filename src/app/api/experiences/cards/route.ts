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
    const search = searchParams.get('search')?.trim() || '';
    const minPrice = Number(searchParams.get('minPrice') || 0);
    const maxPriceRaw = searchParams.get('maxPrice');
    const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : null;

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
    }
    if (search) {
      const existingConditions = where.AND || [];
      where.AND = [
        ...existingConditions,
        {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
            { shortDescription: { contains: search, mode: 'insensitive' } },
            { location: { name: { contains: search, mode: 'insensitive' } } },
            { country: { name: { contains: search, mode: 'insensitive' } } },
          ],
        },
      ];
    }

    const gte = Number.isFinite(minPrice) ? Math.max(0, minPrice) : 0;
    const lte = maxPrice != null && Number.isFinite(maxPrice) ? Math.max(gte, maxPrice) : undefined;
    if (gte > 0 || lte != null) {
      where.price = {
        ...(gte > 0 ? { gte } : {}),
        ...(lte != null ? { lte } : {}),
      };
    }

    const total = await prisma.experience.count({ where });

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
      page,
      limit,
      hasMore: page * limit < total,
    });
  } catch (error) {
    console.error('Error fetching experiences for cards:', error);
    return NextResponse.json(
      { error: 'Failed to fetch experiences' },
      { status: 500 }
    );
  }
}