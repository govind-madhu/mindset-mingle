import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET() {
  try {
    const experiences = await prisma.experience.findMany({
      // where: {
      //   isFeatured: true,
      //   status: 'ACTIVE',
      // },
      select: {
        id: true,
        title: true,
        locationId: true,
        price: true,
        duration: true,
        category: true,
        includes: true,
        imageUrl: true,
        thumbnailUrl: true,
        host: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        reviews: {
          select: {
            rating: true,
          },
        },
        media: {
          select: {
            url: true,
            type: true,
          },
        },
      },
      take: 10,
    });

    const formattedExperiences = experiences.map(experience => ({
      id: experience.id,
      title: experience.title,
      location: experience.locationId,
      imageUrl: experience.media?.find(m => m.type === 'THUMBNAIL')?.url || experience.thumbnailUrl || experience.imageUrl || experience.media?.[0]?.url || '',
      host: {
        name: `${experience.host.firstName} ${experience.host.lastName}`,
        // imageUrl: experience.host.imageUrl,
      },
      rating: experience.reviews.reduce((acc, review) => acc + review.rating, 0) / experience.reviews.length || 0,
      reviewCount: experience.reviews.length,
      price: experience.price,
      duration: experience.duration,
      category: experience.category,
      includes: experience.includes,
    }));

    return NextResponse.json(formattedExperiences);
  } catch (error) {
    console.error('Error fetching featured experiences:', error);
    return NextResponse.json(
      { error: 'Failed to fetch featured experiences' },
      { status: 500 }
    );
  }
} 