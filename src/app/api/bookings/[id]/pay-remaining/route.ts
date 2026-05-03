import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { cookies } from 'next/headers';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getHdfcClient, createHdfcSession, getAppBaseUrl } from '@/lib/paymentGateway';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

async function getAuthenticatedUserId(request: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.id) return session.user.id;

  const cookieStore = cookies();
  const userCookie = cookieStore.get('user');
  if (userCookie) {
    try {
      const user = JSON.parse(decodeURIComponent(userCookie.value));
      return user.id;
    } catch {}
  }
  return null;
}

function generateOrderId(): string {
  return `MM${crypto.randomBytes(9).toString('hex').toUpperCase()}`;
}

function getRemainingAmountDue(booking: any) {
  const explicitRemaining = Number(booking?.payment?.remainingAmount || 0);
  if (explicitRemaining > 0) return Number(explicitRemaining.toFixed(2));

  const total = Number(booking?.totalPrice || 0);
  const paid = Number(booking?.payment?.amount || 0);
  const fallbackRemaining = total - paid;
  return fallbackRemaining > 0 ? Number(fallbackRemaining.toFixed(2)) : 0;
}

function getSafeReturnToFromReferer(request: NextRequest, baseUrl: string) {
  const referer = request.headers.get('referer') || '';
  if (!referer) return '/account/bookings';

  try {
    const appBase = new URL(baseUrl);
    const refUrl = new URL(referer);
    if (refUrl.origin !== appBase.origin) return '/account/bookings';
    return `${refUrl.pathname}${refUrl.search}${refUrl.hash}` || '/account/bookings';
  } catch {
    return '/account/bookings';
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = await getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const booking = await prisma.booking.findFirst({
      where: { id: params.id, userId },
      include: { payment: true, user: true },
    });

    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    const payment = booking.payment as any;
    if (!payment) {
      return NextResponse.json({ error: 'No payment record found for this booking' }, { status: 400 });
    }

    const paymentStatus = String(payment.status || '').toUpperCase();
    const paidAmount = Number(payment.amount || 0);
    const totalPrice = Number(booking.totalPrice || 0);

    // Allow remaining payment if:
    // - Some amount has been paid (partial payment scenario)
    // - Total price > paid amount (balance exists)
    // - Not already fully paid or cancelled
    if (paymentStatus === 'PAID' || paymentStatus === 'CANCELLED') {
      return NextResponse.json({ error: 'This booking does not have a pending balance' }, { status: 400 });
    }

    if (paidAmount <= 0 || totalPrice <= 0) {
      return NextResponse.json({ error: 'Invalid booking or payment state' }, { status: 400 });
    }

    const remainingAmount = getRemainingAmountDue(booking);
    if (remainingAmount <= 0) {
      return NextResponse.json({ error: 'No remaining balance to pay' }, { status: 400 });
    }

    const hdfcConfig = getHdfcClient();
    const newOrderId = generateOrderId();

    const host = request.headers.get('host') || '';
    const protocol = request.headers.get('x-forwarded-proto') || 'https';
    const baseUrl = host ? `${protocol}://${host}` : getAppBaseUrl();
    const returnUrl = new URL('/api/order/hdfc/return', baseUrl);
    returnUrl.searchParams.set('returnTo', getSafeReturnToFromReferer(request, baseUrl));

    const customerEmail = booking.user?.email || undefined;
    const customerPhone = booking.user?.phone || undefined;
    const customerId = `C${crypto.createHash('sha256').update(userId).digest('hex').toUpperCase().slice(0, 19)}`;

    const sessionResponse = await createHdfcSession(hdfcConfig, {
      order_id: newOrderId,
      amount: remainingAmount.toFixed(2),
      payment_page_client_id: hdfcConfig.paymentPageClientId,
      customer_id: customerId,
      customer_email: customerEmail,
      customer_phone: customerPhone,
      action: 'paymentPage',
      return_url: returnUrl.toString(),
      currency: 'INR',
    });

    const redirectUrl = sessionResponse?.payment_links?.web;
    if (!redirectUrl) {
      return NextResponse.json({ error: 'Failed to create payment session for remaining balance' }, { status: 502 });
    }

    // Update booking to the new order ID so the return route can find it
    await prisma.booking.update({
      where: { id: booking.id },
      data: { razorpayOrderId: newOrderId } as any,
    });

    await prisma.payment.update({
      where: { bookingId: booking.id },
      data: {
        razorpayOrderId: newOrderId,
        // Mark as advance-paid stage so return/webhook handlers can finalize this as full payment.
        status: 'PAID_ADVANCE',
        paymentType: 'ADVANCE',
        remainingAmount,
      } as any,
    });

    return NextResponse.json({
      ok: true,
      redirectUrl,
      orderId: newOrderId,
      remainingAmount,
    });
  } catch (error) {
    console.error('[pay-remaining] Error:', error);
    return NextResponse.json({ error: 'Failed to initiate balance payment' }, { status: 500 });
  }
}
