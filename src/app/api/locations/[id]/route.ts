import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { CURRENCY_SYMBOL } from '@/lib/constants';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  try {
    // Find location by ID
    const location = await prisma.location.findUnique({
      where: { id: id },
      include: {
        media: true,
        highlights: true,
        events: {
          include: {
            media: { take: 1 }, // Get one image per event
          },
        },
        experiences: {
          include: {
            media: { take: 1 }, // Get one image per experience
            reviews: true,      // For calculating average rating
          },
        },
      },
    });

    if (!location) {
      return NextResponse.json({ error: 'Location not found' }, { status: 404 });
    }

    // Format data for frontend
    const formattedLocation = {
      id: location.id,
      name: location.name,
      description: location.description || '',
      image: location.media?.[0]?.url || '',

      highlights: location.highlights.map((h) => ({
        title: h.title,
        icon: h.icon,
        description: h.description,
      })),

      experiences: location.experiences.map((exp) => ({
        id: exp.id,
        title: exp.title,
        description: exp.description,
        image: exp.media?.[0]?.url || '',
        duration: exp.duration,
        price: `${CURRENCY_SYMBOL}${exp.price}`,
        rating: exp.reviews.length
          ? exp.reviews.reduce((sum, r) => sum + r.rating, 0) /
            exp.reviews.length
          : 0,
        reviews: exp.reviews.length,
      })),

      upcomingEvents: location.events.map((ev) => ({
        id: ev.id,
        title: ev.title,
        date: new Date(ev.dateTime).toDateString(),
        description: ev.description,
        image: ev.media?.[0]?.url || '',
      })),
    };

    return NextResponse.json(formattedLocation, { status: 200 });
  } catch (error: any) {
    console.error('Error fetching location:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  try {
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

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  try {
    const body = await req.json();
    const { name, description, countryId, imageUrl } = body;

    if (!name || !countryId) {
      return NextResponse.json({ error: 'Name and countryId are required' }, { status: 400 });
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
