import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { cookies } from 'next/headers';
import prisma from '@/lib/prisma';
import { authOptions } from '@/lib/auth';

export const dynamic = 'force-dynamic';

async function getAuthenticatedUserId() {
  const session = await getServerSession(authOptions);
  if (session?.user?.id) return session.user.id;

  const userCookie = cookies().get('user');
  if (userCookie?.value) {
    try {
      const user = JSON.parse(decodeURIComponent(userCookie.value));
      return user?.id ? String(user.id) : null;
    } catch {
      return null;
    }
  }

  return null;
}

export async function POST(request: Request) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const bookingId = String(body.bookingId || '');
    const rating = Number(body.rating);
    const comment = String(body.comment || '').trim();

    if (!bookingId) {
      return NextResponse.json({ error: 'Booking ID is required' }, { status: 400 });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 });
    }

    if (comment.length > 1200) {
      return NextResponse.json({ error: 'Review comment is too long' }, { status: 400 });
    }

    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        userId,
      },
      select: {
        id: true,
        date: true,
        status: true,
        experienceId: true,
        eventId: true,
      },
    });

    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    if (!booking.experienceId && !booking.eventId) {
      return NextResponse.json({ error: 'Booking is not attached to an experience or event' }, { status: 400 });
    }

    const bookingDate = new Date(booking.date);
    const hasHappened = bookingDate <= new Date();
    const bookingStatus = String(booking.status || '').toUpperCase();

    if (bookingStatus === 'CANCELLED') {
      return NextResponse.json({ error: 'Cancelled bookings cannot be reviewed' }, { status: 400 });
    }

    if (!hasHappened && bookingStatus !== 'COMPLETED') {
      return NextResponse.json({ error: 'You can review this after the booking date' }, { status: 400 });
    }

    const existingReview = await prisma.review.findFirst({
      where: {
        userId,
        ...(booking.experienceId ? { experienceId: booking.experienceId } : { eventId: booking.eventId }),
      },
    });

    const review = existingReview
      ? await prisma.review.update({
          where: { id: existingReview.id },
          data: {
            rating,
            comment: comment || null,
            date: new Date(),
          },
        })
      : await prisma.review.create({
          data: {
            userId,
            experienceId: booking.experienceId || null,
            eventId: booking.eventId || null,
            rating,
            comment: comment || null,
            date: new Date(),
          },
        });

    return NextResponse.json({ review });
  } catch (error) {
    console.error('[Reviews API] Failed to submit review:', error);
    return NextResponse.json({ error: 'Failed to submit review' }, { status: 500 });
  }
}
