import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '9', 10);
    const country = searchParams.get('country');

    const where: any = {};
    if (country && country !== 'All Countries') {
      where.country = { name: country };
    }

    // Get total count for pagination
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
      orderBy: { createdAt: 'desc' },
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
      isFeatured: exp.isFeatured,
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