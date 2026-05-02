import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from "next-auth/next";
import { authOptions } from '@/lib/auth';
import { cookies } from 'next/headers';
import { buildNotificationData, sendBookingCancelledNotification, sendCancellationRequestedNotification } from '@/lib/bookingNotifications';

export const dynamic = "force-dynamic";

const prisma = new PrismaClient();

async function getAuthenticatedUserId(request: Request) {
  // First, try to get user from NextAuth session
  const session = await getServerSession(authOptions);
  if (session?.user?.id) {
    return session.user.id;
  }

  // Fallback to legacy auth methods
  // Try cookie auth
  const cookieStore = cookies();
  const userCookie = cookieStore.get('user');
  if (userCookie) {
    try {
      const user = JSON.parse(decodeURIComponent(userCookie.value));
      return user.id;
    } catch { }
  }

  // Try JWT token auth if no cookie
  try {
    const cookieHeader = request.headers.get('cookie') || '';
    const token = cookieHeader
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('auth-token='))
      ?.split('=')[1];
    if (token) {
      const jwt = await import('jsonwebtoken');
      const decoded: any = jwt.verify(token, process.env.JWT_SECRET!);
      return decoded?.userId;
    }
  } catch { }

  return null;
}

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const userId = await getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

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
            location: { select: { name: true } },
            media: { take: 1, select: { url: true } }
          },
        },
        event: {
          select: {
            id: true,
            title: true,
            location: { select: { name: true } },
            thumbnailUrl: true
          }
        }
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
    const userId = await getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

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
        { error: `Cannot cancel this booking because it is ${booking.status.toLowerCase()}` },
        { status: 400 }
      );
    }

    // Parse body for cancellation reason (if provided)
    const body = await request.json().catch(() => ({}));
    const { cancellationReason } = body;

    // Update the booking status to CANCELLATION_REQUESTED by setting the flag
    const updatedBooking = await prisma.booking.update({
      where: {
        id: params.id,
      },
      data: {
        cancellationRequested: true,
        userCancellationReason: cancellationReason || undefined,
      },
    });

    if (!booking.cancellationRequested) {
      try {
        const fullBooking = await prisma.booking.findUnique({
          where: { id: params.id },
          include: {
            user: { select: { email: true, firstName: true, lastName: true } },
            experience: {
              select: {
                title: true,
                paymentMethod: true,
                host: { select: { email: true, firstName: true, lastName: true } },
              },
            },
            event: {
              select: {
                title: true,
                paymentMethod: true,
                host: { select: { email: true, firstName: true, lastName: true } },
              },
            },
            payment: { select: { amount: true, status: true } },
          },
        });

        if (fullBooking) {
          const notifData = buildNotificationData(fullBooking as any);
          sendCancellationRequestedNotification(notifData, cancellationReason).catch((err) =>
            console.error('[bookings/:id DELETE] Cancellation request notification failed:', err)
          );
        }
      } catch (notifErr) {
        console.error('[bookings/:id DELETE] Failed to build cancellation request notification:', notifErr);
      }
    }

    return NextResponse.json(updatedBooking);
  } catch (error) {
    console.error('Error cancelling booking:', error);
    return NextResponse.json(
      { error: 'Failed to cancel booking', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const userId = await getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { status, date, time } = body;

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

    const updateData: any = {};

    // Handle Status Update
    if (status) {
      if (!['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'CANCELLATION_REQUESTED'].includes(status)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
      }

      if (status === 'CANCELLATION_REQUESTED') {
        updateData.cancellationRequested = true;
      } else {
        updateData.status = status;
        // If status is changed to something else (e.g. CANCELLED or CONFIRMED), we might want to clear the request flag?
        // For now, let's say if status becomes CANCELLED, request is fulfilled.
        if (status === 'CANCELLED') {
          updateData.cancellationRequested = false;
        }
      }
    }

    // Handle Reschedule (Date/Time Update)
    if (date) {
      const newDate = new Date(date);
      const now = new Date();
      if (newDate < now) {
        return NextResponse.json({ error: 'Cannot reschedule to the past' }, { status: 400 });
      }
      updateData.date = newDate;
    }

    if (time) {
      updateData.time = time;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });
    }

    // Update the booking
    const updatedBooking = await prisma.booking.update({
      where: {
        id: params.id,
      },
      data: updateData,
    });

    if (status === 'CANCELLATION_REQUESTED' && !booking.cancellationRequested) {
      try {
        const fullBooking = await prisma.booking.findUnique({
          where: { id: params.id },
          include: {
            user: { select: { email: true, firstName: true, lastName: true } },
            experience: {
              select: {
                title: true,
                paymentMethod: true,
                host: { select: { email: true, firstName: true, lastName: true } },
              },
            },
            event: {
              select: {
                title: true,
                paymentMethod: true,
                host: { select: { email: true, firstName: true, lastName: true } },
              },
            },
            payment: { select: { amount: true, status: true } },
          },
        });

        if (fullBooking) {
          const notifData = buildNotificationData(fullBooking as any);
          const reason = body?.cancellationReason || booking?.userCancellationReason || booking?.cancellationReason || undefined;
          sendCancellationRequestedNotification(notifData, reason).catch((err) =>
            console.error('[bookings/:id PATCH] Cancellation request notification failed:', err)
          );
        }
      } catch (notifErr) {
        console.error('[bookings/:id PATCH] Failed to build cancellation request notification:', notifErr);
      }
    }

    if (status === 'CANCELLED' && booking.status !== 'CANCELLED') {
      try {
        const fullBooking = await prisma.booking.findUnique({
          where: { id: params.id },
          include: {
            user: { select: { email: true, firstName: true, lastName: true } },
            experience: {
              select: {
                title: true,
                paymentMethod: true,
                host: { select: { email: true, firstName: true, lastName: true } },
              },
            },
            event: {
              select: {
                title: true,
                paymentMethod: true,
                host: { select: { email: true, firstName: true, lastName: true } },
              },
            },
            payment: { select: { amount: true, status: true } },
          },
        });

        if (fullBooking) {
          const notifData = buildNotificationData(fullBooking as any);
          const reason = body?.cancellationReason || booking?.userCancellationReason || booking?.cancellationReason || undefined;
          sendBookingCancelledNotification(notifData, reason).catch(err =>
            console.error('[bookings/:id] Cancellation notification failed:', err)
          );
        }
      } catch (notifErr) {
        console.error('[bookings/:id] Failed to build cancellation notification:', notifErr);
      }
    }

    return NextResponse.json(updatedBooking);
  } catch (error) {
    console.error('Error updating booking:', error);
    return NextResponse.json(
      { error: 'Failed to update booking' },
      { status: 500 }
    );
  }
} 