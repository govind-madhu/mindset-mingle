import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '9', 10);
    const country = searchParams.get('country');
    const includes = searchParams.get('includes'); 

    const where: any = {};
    
    // Country filter
    if (country && country !== 'All Countries') {
      where.country = { name: country };
    }

    // Includes filter (works with JSON column)
    if (includes && includes !== 'All') {
      where.includes = {
        array_contains: [includes], // ✅ match if includes JSON array contains this string
      };
      console.log('Filtering by includes:', includes, 'where clause:', where);
    }

    // Get total count for pagination with the same filters
    const total = await prisma.experience.count({ where });

    // Fetch paginated experiences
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
    });
  } catch (error) {
    console.error('Error fetching experiences for cards:', error);
    return NextResponse.json(
      { error: 'Failed to fetch experiences' },
      { status: 500 }
    );
  }
}
