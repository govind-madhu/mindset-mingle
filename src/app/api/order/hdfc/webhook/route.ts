import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { calculateAndDistributeCommissions } from '@/lib/commissionCalculation';

export const dynamic = 'force-dynamic';

/**
 * HDFC SmartGateway Webhook Handler
 * Receives asynchronous payment notifications from HDFC
 * Configured in HDFC Dashboard: Settings → Webhook
 * 
 * Authentication: Basic Auth with username:password from Dashboard
 */
export async function POST(request: NextRequest) {
  try {
    // Verify webhook authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Basic ')) {
      console.error('[HDFC Webhook] Missing or invalid authorization header');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Decode Basic Auth credentials
    const base64Credentials = authHeader.substring(6);
    const credentials = Buffer.from(base64Credentials, 'base64').toString('utf-8');
    const [username, password] = credentials.split(':');

    // Verify credentials match dashboard configuration
    const expectedUsername = process.env.HDFC_WEBHOOK_USERNAME;
    const expectedPassword = process.env.HDFC_WEBHOOK_PASSWORD;

    if (!expectedUsername || !expectedPassword) {
      console.error('[HDFC Webhook] Webhook credentials not configured');
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }

    if (username !== expectedUsername || password !== expectedPassword) {
      console.error('[HDFC Webhook] Invalid credentials');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse webhook payload
    const payload = await request.json();
    console.log('[HDFC Webhook] Received:', JSON.stringify(payload, null, 2));

    const { order_id, status, amount, txn_id, event_name } = payload;

    if (!order_id) {
      console.error('[HDFC Webhook] Missing order_id in payload');
      return NextResponse.json({ error: 'Missing order_id' }, { status: 400 });
    }

    // Find booking by order ID
    const booking = await prisma.booking.findFirst({
      where: { razorpayOrderId: order_id },
      include: {
        payment: true,
        experience: { select: { hostId: true } },
        event: { select: { hostId: true } },
      },
    });

    if (!booking) {
      console.log('[HDFC Webhook] Booking not found for order:', order_id);
      // Still return 200 to acknowledge receipt
      return NextResponse.json({ received: true, message: 'Booking not found' });
    }

    console.log('[HDFC Webhook] Processing for booking:', booking.id);

    // Map HDFC status to booking/payment status
    const statusMap: Record<string, string> = {
      'CHARGED': 'CONFIRMED',
      'COD_INITIATED': 'CONFIRMED',
      'AUTHENTICATION_FAILED': 'CANCELLED',
      'AUTHORIZATION_FAILED': 'CANCELLED',
      'JUSPAY_DECLINED': 'CANCELLED',
      'CANCELLED': 'CANCELLED',
      'USER_ABORTED': 'CANCELLED',
    };

    const paymentStatusMap: Record<string, string> = {
      'CHARGED': 'PAID',
      'COD_INITIATED': 'PAID',
      'AUTHENTICATION_FAILED': 'CANCELLED',
      'AUTHORIZATION_FAILED': 'CANCELLED',
      'JUSPAY_DECLINED': 'CANCELLED',
      'CANCELLED': 'CANCELLED',
      'USER_ABORTED': 'CANCELLED',
    };

    const bookingStatus = statusMap[status] || booking.status;
    const paymentStatus = paymentStatusMap[status] || booking.payment?.status || 'PENDING';

    // Update booking
    await prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: bookingStatus as any,
      },
    });

    // Update payment
    if (booking.payment) {
      await prisma.payment.update({
        where: { id: booking.payment.id },
        data: {
          status: paymentStatus as any,
          ...(txn_id && { razorpayPaymentId: txn_id }),
          ...(amount && { amount: Number(amount) }),
        } as any,
      });
    }

    if (bookingStatus === 'CONFIRMED') {
      const hostId = booking.experience?.hostId || booking.event?.hostId || null;
      const totalAmount = Number(booking.totalPrice || amount || booking.payment?.amount || 0);

      if (hostId && totalAmount > 0) {
        calculateAndDistributeCommissions(booking.id, totalAmount, hostId).catch((error) => {
          console.error('[HDFC Webhook] Commission calculation failed:', error);
        });
      }
    }

    console.log('[HDFC Webhook] Updated:', {
      bookingId: booking.id,
      orderId: order_id,
      status: bookingStatus,
      paymentStatus,
      eventName: event_name,
    });

    // Always return 200 to acknowledge receipt
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('[HDFC Webhook] Error:', error);
    // Still return 200 to prevent retries for unrecoverable errors
    return NextResponse.json({ received: true, error: 'Processing error' });
  }
}
