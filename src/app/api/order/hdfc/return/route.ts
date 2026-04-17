import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAppBaseUrl, getHdfcClient, getHdfcOrderStatus } from '@/lib/paymentGateway';

export const dynamic = 'force-dynamic';

function getSafeReturnPath(request: NextRequest, appBase: string) {
  const { searchParams } = new URL(request.url);
  const returnTo = searchParams.get('returnTo') || '';

  if (!returnTo) {
    return '/booking/confirmation';
  }

  try {
    const appUrl = new URL(appBase);
    const target = new URL(returnTo, appBase);

    if (target.origin !== appUrl.origin) {
      return '/booking/confirmation';
    }

    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return '/booking/confirmation';
  }
}

function getPaymentResult(status: string) {
  const normalized = String(status || '').toUpperCase();

  if (normalized === 'CHARGED') {
    return 'success';
  }

  if (
    normalized.includes('CANCEL') ||
    normalized.includes('ABORT') ||
    normalized.includes('FAIL') ||
    normalized.includes('DECLIN') ||
    normalized === 'AUTHORIZATION_FAILED' ||
    normalized === 'AUTHENTICATION_FAILED'
  ) {
    return 'cancelled';
  }

  if (normalized === 'PENDING' || normalized === 'PENDING_VBV') {
    return 'pending';
  }

  switch (status) {
    case 'CHARGED':
      return 'success';
    case 'AUTHORIZATION_FAILED':
    case 'AUTHENTICATION_FAILED':
    case 'CANCELLED':
    case 'CANCELLED_BY_USER':
    case 'USER_ABORTED':
    case 'ABORTED':
    case 'FAILED':
      return 'cancelled';
    case 'PENDING':
    case 'PENDING_VBV':
    default:
      return 'pending';
  }
}

function getCallbackResultHint(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const pairs = Array.from(searchParams.entries());

  if (pairs.length === 0) {
    return null;
  }

  const haystack = pairs
    .map(([k, v]) => `${String(k || '').toUpperCase()}=${String(v || '').toUpperCase()}`)
    .join('&');

  if (
    haystack.includes('CANCEL') ||
    haystack.includes('ABORT') ||
    haystack.includes('FAIL') ||
    haystack.includes('DECLIN') ||
    haystack.includes('AUTHENTICATION_FAILED') ||
    haystack.includes('AUTHORIZATION_FAILED') ||
    haystack.includes('ERROR=TRUE')
  ) {
    return 'cancelled';
  }

  if (haystack.includes('CHARGED') || haystack.includes('SUCCESS')) {
    return 'success';
  }

  return null;
}

function classifyFromGatewayPayload(payload: unknown) {
  try {
    const text = JSON.stringify(payload || {}).toUpperCase();

    if (!text) return null;

    if (text.includes('CHARGED') || text.includes('CAPTURED') || text.includes('SUCCESS')) {
      return 'success';
    }

    if (
      text.includes('CANCEL') ||
      text.includes('ABORT') ||
      text.includes('FAIL') ||
      text.includes('DECLIN') ||
      text.includes('AUTHENTICATION_FAILED') ||
      text.includes('AUTHORIZATION_FAILED')
    ) {
      return 'cancelled';
    }

    return null;
  } catch {
    return null;
  }
}

async function extractOrderId(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  let orderId = searchParams.get('order_id') || searchParams.get('orderId') || '';

  if (orderId) return orderId;

  const contentType = request.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const body = await request.json().catch(() => ({}));
    orderId = body?.order_id || body?.orderId || '';
    return orderId;
  }

  const form = await request.formData().catch(() => null);
  if (form) {
    orderId = String(form.get('order_id') || form.get('orderId') || '');
  }

  return orderId;
}

async function processHdfcReturn(request: NextRequest) {
  const orderId = await extractOrderId(request);
  const appBase = getAppBaseUrl();
  const returnPath = getSafeReturnPath(request, appBase);
  const { searchParams } = new URL(request.url);
  const bookingId = searchParams.get('bookingId');

  // Check for cancellation hints in URL even without order_id
  const callbackHint = getCallbackResultHint(request);
  
  if (!orderId) {
    console.log('[hdfc-return] Missing order_id, checking for cancellation signals');
    
    // If user cancelled or aborted, redirect with cancellation message
    if (callbackHint === 'cancelled') {
      const cancelUrl = new URL(returnPath, appBase);
      cancelUrl.searchParams.set('payment', 'cancelled');
      cancelUrl.searchParams.set('reason', 'user_cancelled');
      return NextResponse.redirect(cancelUrl);
    }
    
    // Otherwise show generic error
    const redirectUrl = new URL(returnPath, appBase);
    redirectUrl.searchParams.set('payment', 'error');
    redirectUrl.searchParams.set('error', 'missing_order_id');
    return NextResponse.redirect(redirectUrl);
  }

  const hdfcConfig = getHdfcClient();

  const booking = await prisma.booking.findFirst({
    where: { razorpayOrderId: orderId },
    include: { payment: true },
  });

  if (!booking) {
    const redirectUrl = new URL(returnPath, appBase);
    redirectUrl.searchParams.set('payment', 'error');
    redirectUrl.searchParams.set('error', 'booking_not_found');
    redirectUrl.searchParams.set('orderId', orderId);
    return NextResponse.redirect(redirectUrl);
  }

  // Fetch order status from HDFC using Basic Auth API
  const statusResponse = await getHdfcOrderStatus(hdfcConfig, orderId);
  const status = String(statusResponse?.status || '').toUpperCase();
  const paidAmount = Number(statusResponse?.amount || booking.payment?.amount || 0);
  const callbackHint = getCallbackResultHint(request);
  const payloadHint = classifyFromGatewayPayload(statusResponse);
  const derivedResult = callbackHint || payloadHint || getPaymentResult(status);
  const paymentResult = derivedResult === 'success' ? 'success' : 'cancelled';

  console.log('[hdfc-return] order status resolved', {
    orderId,
    status,
    callbackHint,
    payloadHint,
    paymentResult,
  });

  let bookingStatus: 'PENDING' | 'CONFIRMED' | 'CANCELLED' = 'PENDING';
  let paymentStatus: 'PENDING' | 'PAID' | 'CANCELLED' = 'PENDING';

  if (paymentResult === 'success') {
    bookingStatus = 'CONFIRMED';
    paymentStatus = 'PAID';
  } else if (paymentResult === 'cancelled') {
    bookingStatus = 'CANCELLED';
    paymentStatus = 'CANCELLED';
  } else {
    bookingStatus = 'PENDING';
    paymentStatus = 'PENDING';
  }

  await prisma.booking.update({
    where: { id: booking.id },
    data: {
      status: bookingStatus,
      razorpayOrderId: orderId,
    } as any,
  });

  await prisma.payment.upsert({
    where: { bookingId: booking.id },
    update: {
      amount: paidAmount,
      paymentMethod: 'hdfc',
      status: paymentStatus,
      refunded: false,
      razorpayOrderId: orderId,
    } as any,
    create: {
      bookingId: booking.id,
      amount: paidAmount,
      paymentMethod: 'hdfc',
      status: paymentStatus,
      refunded: false,
      razorpayOrderId: orderId,
    } as any,
  });

  const redirectUrl = new URL(returnPath, appBase);
  redirectUrl.searchParams.set('bookingId', booking.id);
  redirectUrl.searchParams.set('orderId', orderId);
  redirectUrl.searchParams.set('paymentGateway', 'HDFC');
  redirectUrl.searchParams.set('paymentResult', paymentResult);
  redirectUrl.searchParams.set('paymentStatus', status);
  return NextResponse.redirect(redirectUrl);
}

export async function GET(request: NextRequest) {
  try {
    return await processHdfcReturn(request);
  } catch (error) {
    console.error('[hdfc-return] GET failed:', error);
    const appBase = getAppBaseUrl();
    const redirectUrl = new URL('/booking/confirmation?error=payment_callback_failed', appBase);
    return NextResponse.redirect(redirectUrl);
  }
}

export async function POST(request: NextRequest) {
  try {
    return await processHdfcReturn(request);
  } catch (error) {
    console.error('[hdfc-return] POST failed:', error);
    const appBase = getAppBaseUrl();
    const redirectUrl = new URL('/booking/confirmation?error=payment_callback_failed', appBase);
    return NextResponse.redirect(redirectUrl);
  }
}
