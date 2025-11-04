import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    // Get the user ID from the session (you'll need to implement authentication)
    const userId = 'user-id'; // Replace with actual user ID from session

    const booking = await prisma.booking.findFirst({
      where: {
        id: params.id,
        userId,
      },
      include: {
        experience: {
          select: {
            id: true,
            title: true,
            // imageUrl: true,
            location: true,
          },
        },
      },
    });

    if (!booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(booking);
  } catch (error) {
    console.error('Error fetching booking:', error);
    return NextResponse.json(
      { error: 'Failed to fetch booking' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    // Get the user ID from the session (you'll need to implement authentication)
    const userId = 'user-id'; // Replace with actual user ID from session

    // Check if the booking exists and belongs to the user
    const booking = await prisma.booking.findFirst({
      where: {
        id: params.id,
        userId,
      },
    });

    if (!booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    // Check if the booking can be cancelled (e.g., not already completed or cancelled)
    if (booking.status === 'COMPLETED' || booking.status === 'CANCELLED') {
      return NextResponse.json(
        { error: 'Cannot cancel this booking' },
        { status: 400 }
      );
    }

    // Update the booking status to CANCELLED
    const updatedBooking = await prisma.booking.update({
      where: {
        id: params.id,
      },
      data: {
        status: 'CANCELLED',
      },
      include: {
        experience: {
          select: {
            id: true,
            title: true,
            // imageUrl: true,
            location: true,
          },
        },
      },
    });

    return NextResponse.json(updatedBooking);
  } catch (error) {
    console.error('Error cancelling booking:', error);
    return NextResponse.json(
      { error: 'Failed to cancel booking' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { status } = body;

    // Validate status
    if (!['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'].includes(status)) {
      return NextResponse.json(
        { error: 'Invalid status' },
        { status: 400 }
      );
    }

    // Get the user ID from the session (you'll need to implement authentication)
    const userId = 'user-id'; // Replace with actual user ID from session

    // Check if the booking exists and belongs to the user
    const booking = await prisma.booking.findFirst({
      where: {
        id: params.id,
        userId,
      },
    });

    if (!booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    // Update the booking status
    const updatedBooking = await prisma.booking.update({
      where: {
        id: params.id,
      },
      data: {
        status,
      },
      include: {
        experience: {
          select: {
            id: true,
            title: true,
            // imageUrl: true,
            location: true,
          },
        },
      },
    });

    return NextResponse.json(updatedBooking);
  } catch (error) {
    console.error('Error updating booking:', error);
    return NextResponse.json(
      { error: 'Failed to update booking' },
      { status: 500 }
    );
  }
} 