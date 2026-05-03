import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import Razorpay from 'razorpay';

export const dynamic = 'force-dynamic';

const KEY_ID = process.env.RAZORPAY_KEY_ID;
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;
const razorpay = KEY_ID && KEY_SECRET ? new Razorpay({ key_id: KEY_ID, key_secret: KEY_SECRET }) : null;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const bookingId = searchParams.get('bookingId');
    const orderId = searchParams.get('orderId');

    console.log('[confirmation API] Looking for booking with:', { bookingId, orderId });

    let booking = null;

    if (bookingId) {
      console.log('[confirmation API] Searching by bookingId:', bookingId);
      booking = await prisma.booking.findUnique({
        where: { id: String(bookingId) },
        include: { payment: true, experience: true, event: true, package: true, user: true },
      });
      console.log('[confirmation API] Found booking:', booking ? `${booking.id} (status: ${booking.status})` : 'null');
    } else if (orderId) {
      console.log('[confirmation API] Searching by orderId:', orderId);
      booking = await prisma.booking.findFirst({
        where: { razorpayOrderId: String(orderId) },
        include: { payment: true, experience: true, event: true, package: true, user: true },
      });
      console.log('[confirmation API] Found booking via stored order id:', booking ? `${booking.id} (status: ${booking.status})` : 'null');

      if (booking) {
        return NextResponse.json(booking);
      }

      // try to fetch razorpay order and read receipt which we used to store booking id
      try {
        if (!razorpay) {
          return NextResponse.json(
            { error: 'Razorpay is not configured for order lookup' },
            { status: 400 }
          );
        }
        const rOrder = await razorpay.orders.fetch(orderId);
        const receipt = rOrder?.receipt;
        console.log('[confirmation API] Razorpay order receipt:', receipt);
        if (receipt) {
          booking = await prisma.booking.findUnique({
            where: { id: String(receipt) },
            include: { payment: true, experience: true, event: true, package: true, user: true },
          });
          console.log('[confirmation API] Found booking via receipt:', booking ? `${booking.id} (status: ${booking.status})` : 'null');
        }
      } catch (e) {
        console.error('[confirmation API] Failed to fetch razorpay order or associated booking', e);
        return NextResponse.json(
          { error: 'Failed to fetch Razorpay order' },
          { status: 500 }
        );
      }
    } else {
      return NextResponse.json(
        { error: 'No bookingId or orderId provided' },
        { status: 400 }
      );
    }

    if (!booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(booking);
  } catch (error) {
    console.error('[confirmation API] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
