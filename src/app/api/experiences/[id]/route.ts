import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  try {
    const experience = await prisma.experience.findUnique({
      where: { id },
      include: {
        location: true,
        host: true,
        reviews: true,
        bookings: true,
      },
    });
    if (!experience) {
      return NextResponse.json({ error: 'Experience not found' }, { status: 404 });
    }
    return NextResponse.json(experience);
  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  try {
    const body = await req.json();
    const {
      title,
      description,
      shortDescription,
      price,
      category,
      language,
      duration,
      maxParticipants,
      requirements,
      includes,
      hostId,
      countryId,
      locationId,
      imageUrl,
    } = body;

    if (!title || !description || !price || !hostId || !countryId || !locationId) {
      return NextResponse.json({ 
        error: 'Title, description, price, hostId, countryId, and locationId are required' 
      }, { status: 400 });
    }

    // Update experience
    const experience = await prisma.experience.update({
      where: { id },
      data: {
        title,
        description,
        shortDescription: shortDescription || description.substring(0, 100),
        price: parseFloat(price),
        category: category || 'General',
        language: language || 'English',
        duration: duration || '2 hours',
        maxParticipants: maxParticipants || 10,
        requirements: requirements || [],
        includes: includes || [],
        hostId,
        countryId,
        locationId,
      },
    });

    // Update or create media record if imageUrl is provided
    if (imageUrl) {
      const existingMedia = await prisma.media.findFirst({
        where: { experienceId: id }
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
            experienceId: id,
          },
        });
      }
    }

    return NextResponse.json({ 
      message: 'Experience updated successfully', 
      experience: {
        id: experience.id,
        title: experience.title,
        description: experience.description,
        price: experience.price,
      }
    });
  } catch (error) {
    console.error('Error updating experience:', error);
    return NextResponse.json({ error: 'Failed to update experience' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  try {
    // Delete associated media first
    await prisma.media.deleteMany({
      where: { experienceId: id }
    });

    // Delete the experience
    await prisma.experience.delete({
      where: { id }
    });

    return NextResponse.json({ message: 'Experience deleted successfully' });
  } catch (error) {
    console.error('Error deleting experience:', error);
    return NextResponse.json({ error: 'Failed to delete experience' }, { status: 500 });
  }
}
