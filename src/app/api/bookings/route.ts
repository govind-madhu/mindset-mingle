import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

// Schema for creating a booking
const createBookingSchema = z.object({
  experienceId: z.string(),
  date: z.string().refine((date) => {
    const selectedDate = new Date(date);
    const today = new Date();
    return selectedDate >= today;
  }, 'Booking date must be in the future'),
  guests: z.number().min(1),
});

export async function GET() {
  try {
    // Get the user ID from the session (you'll need to implement authentication)
    // const userId = 'user-id'; // Replace with actual user ID from session

    const bookings = await prisma.booking.findMany({
      where: {
        // userId,
      },
      include: {
        experience: {
          select: {
            id: true,
            title: true,
            price: true,
            location: {
              select: { name: true }
            },
            media: {
              where: { type: 'IMAGE' },
              select: { url: true },
              take: 1
            },
            reviews: {
              select: { rating: true }
            },
          },
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        payment: {
          select: {
            id: true,
            amount: true,
            status: true,
          },
        },
      },
      orderBy: {
        date: 'desc',
      },
    });

    // Transform for frontend
    const formatted = bookings.map(b => ({
      ...b,
      experience: b.experience && {
        ...b.experience,
        imageUrl: b.experience.media[0]?.url ?? '',
        location: b.experience.location?.name ?? '',
        rating: b.experience.reviews.length
          ? b.experience.reviews.reduce((a, r) => a + r.rating, 0) / b.experience.reviews.length
          : 0
      }
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    console.error('Error fetching bookings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch bookings' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validatedData = createBookingSchema.parse(body);

    // Get the user ID from the session (you'll need to implement authentication)
    const userId = 'user-id'; // Replace with actual user ID from session

    // Get the experience to calculate the total price
    const experience = await prisma.experience.findUnique({
      where: {
        id: validatedData.experienceId,
      },
    });

    if (!experience) {
      return NextResponse.json(
        { error: 'Experience not found' },
        { status: 404 }
      );
    }

    // Calculate total price
    const totalPrice = experience.price * validatedData.guests;

    // Create the booking
    const booking = await prisma.booking.create({
      data: {
        userId,
        experienceId: validatedData.experienceId,
        date: new Date(validatedData.date),
        participants: validatedData.guests,
        time: '09:00',
        // totalPrice,
        status: 'PENDING',
      },
      include: {
        experience: {
          select: {
            id: true,
            title: true,
            // imageUrl: true,
            price: true,
            location: {
              select: { name: true }
            },
            media: {
              where: { type: 'IMAGE' },
              select: { url: true },
              take: 1
            },
            reviews: {
              select: { rating: true }
            },
          },
        },
      },
    });

    return NextResponse.json(booking);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error creating booking:', error);
    return NextResponse.json(
      { error: 'Failed to create booking' },
      { status: 500 }
    );
  }
} 