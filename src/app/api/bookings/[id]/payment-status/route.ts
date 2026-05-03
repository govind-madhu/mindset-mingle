import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { cookies } from 'next/headers';
import { authOptions } from '@/lib/auth';
import { buildHdfcGatewayResponseSnapshot } from '@/lib/hdfcOrderStatusLog';
import prisma from '@/lib/prisma';
import { getHdfcClient, getHdfcOrderStatus } from '@/lib/paymentGateway';

export const dynamic = 'force-dynamic';

type PaymentResult = 'success' | 'cancelled' | 'pending';

async function getAuthenticatedUserId(request: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.id) {
    return session.user.id;
  }

  const cookieStore = cookies();
  const userCookie = cookieStore.get('user');
  if (userCookie) {
    try {
      const user = JSON.parse(decodeURIComponent(userCookie.value));
      return user.id;
    } catch {}
  }

  try {
    const cookieHeader = request.headers.get('cookie') || '';
    const token = cookieHeader
      .split(';')
      .map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith('auth-token='))
      ?.split('=')[1];

    if (token) {
      const jwt = await import('jsonwebtoken');
      const decoded: any = jwt.verify(token, process.env.JWT_SECRET!);
      return decoded?.userId;
    }
  } catch {}

  return null;
}

function classifyPaymentResult(statusText: string): PaymentResult {
  const status = String(statusText || '').trim().toUpperCase();

  if (status === 'CHARGED' || status === 'CAPTURED' || status === 'COD_INITIATED') {
    return 'success';
  }

  if (
    status === 'AUTHORIZING' ||
    status === 'AUTHORIZED' ||
    status === 'PENDING' ||
    status === 'PENDING_VBV' ||
    status === 'NEW' ||
    status === 'CREATED' ||
    status === 'TO_BE_CHARGED'
  ) {
    return 'pending';
  }

  if (
    status.includes('CANCEL') ||
    status.includes('ABORT') ||
    status.includes('FAIL') ||
    status.includes('DECLIN') ||
    status === 'AUTHENTICATION_FAILED' ||
    status === 'AUTHORIZATION_FAILED'
  ) {
    return 'cancelled';
  }

  return 'pending';
}

function resolveGatewayStatus(statusResponse: any) {
  const candidates = {
    status: statusResponse?.status,
    order_status: statusResponse?.order_status,
    txn_status: statusResponse?.txn_status,
    transaction_status: statusResponse?.transaction_status,
    txn_detail_status: statusResponse?.txn_detail?.status,
    transaction_status_nested: statusResponse?.transaction?.status,
  };

  const resolvedRaw = [
    candidates.status,
    candidates.order_status,
    candidates.txn_status,
    candidates.transaction_status,
    candidates.txn_detail_status,
    candidates.transaction_status_nested,
  ].find((value) => value !== undefined && value !== null && String(value).trim() !== '');

  return {
    resolvedStatus: String(resolvedRaw || '').trim().toUpperCase(),
    candidates,
  };
}

function normalizeGatewayAmount(rawAmount: unknown, currentAmount?: number | null) {
  const parsed = Number(rawAmount);
  const bookedAmount = currentAmount || 0;

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return bookedAmount;
  }

  if (!bookedAmount) {
    return parsed;
  }

  if (Math.abs(parsed - bookedAmount) < 0.01) {
    return parsed;
  }

  if (Math.abs(parsed / 100 - bookedAmount) < 0.01) {
    return parsed / 100;
  }

  return bookedAmount;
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
      where: {
        id: params.id,
        userId,
      },
      include: {
        payment: true,
      },
    });

    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    const paymentMethod = String(booking.payment?.paymentMethod || '').toUpperCase();
    if (paymentMethod !== 'HDFC') {
      return NextResponse.json({ error: 'Manual refresh is only available for HDFC payments' }, { status: 400 });
    }

    const orderId = booking.payment?.razorpayOrderId || booking.razorpayOrderId;
    if (!orderId) {
      return NextResponse.json({ error: 'Missing HDFC order reference for this booking' }, { status: 400 });
    }

    const gatewayResponse = await getHdfcOrderStatus(getHdfcClient(), orderId);
    const { resolvedStatus: gatewayStatus, candidates: statusCandidates } = resolveGatewayStatus(gatewayResponse);
    const paymentResult = classifyPaymentResult(gatewayStatus);

    const existingPaymentType = (booking.payment as any)?.paymentType || 'FULL';
    const existingStatus = String(booking.payment?.status || '').toUpperCase();
    const existingPaid = Number(booking.payment?.amount || 0);
    const hasAdvanceAlreadyPaid =
      existingPaymentType === 'ADVANCE' &&
      existingPaid > 0 &&
      existingStatus !== 'PENDING' &&
      existingStatus !== 'CANCELLED';

    let bookingStatus: 'PENDING' | 'CONFIRMED' | 'CANCELLED' =
      paymentResult === 'success' ? 'CONFIRMED' : paymentResult === 'cancelled' ? 'CANCELLED' : 'PENDING';

    const isPayingBalance = existingStatus === 'PAID_ADVANCE';
    let paymentStatus: string = paymentResult === 'success'
      ? (isPayingBalance ? 'PAID' : existingPaymentType === 'ADVANCE' ? 'PAID_ADVANCE' : 'PAID')
      : paymentResult === 'cancelled' ? 'CANCELLED' : 'PENDING';
    let remainingAmount = paymentStatus === 'PAID' ? 0 : Number(((booking.payment as any)?.remainingAmount ?? 0));

    if (paymentResult === 'cancelled' && hasAdvanceAlreadyPaid) {
      bookingStatus = booking.status === 'CONFIRMED' ? 'CONFIRMED' : 'PENDING';
      paymentStatus = existingStatus === 'PARTIALLY_PAID' ? 'PARTIALLY_PAID' : 'PAID_ADVANCE';
      remainingAmount = Number(((booking.payment as any)?.remainingAmount ?? 0));
    }

    const amount = paymentResult === 'cancelled' && hasAdvanceAlreadyPaid
      ? Number(booking.payment?.amount || 0)
      : normalizeGatewayAmount(
          gatewayResponse?.txn_amount || gatewayResponse?.amount,
          booking.payment?.amount
        );

    const gatewayResponseSnapshot = buildHdfcGatewayResponseSnapshot({
      source: 'payment_status_refresh',
      orderId,
      txnId: gatewayResponse?.txn_id ? String(gatewayResponse.txn_id) : null,
      status: gatewayStatus || null,
      amount: gatewayResponse?.txn_amount || gatewayResponse?.amount,
      statusCandidates: statusCandidates as Record<string, unknown>,
      orderStatusResponse: gatewayResponse as Record<string, unknown>,
      existingGatewayResponse: booking.payment?.gatewayResponse,
    });

    await prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: bookingStatus,
        razorpayOrderId: orderId,
      } as any,
    });

    const updatedPayment = await prisma.payment.upsert({
      where: { bookingId: booking.id },
      update: {
        paymentMethod: 'hdfc',
        status: paymentStatus,
        amount,
        refunded: false,
        razorpayOrderId: orderId,
        remainingAmount,
        gatewayResponse: gatewayResponseSnapshot,
        ...(gatewayResponse?.txn_id ? { razorpayPaymentId: gatewayResponse.txn_id } : {}),
      } as any,
      create: {
        bookingId: booking.id,
        paymentMethod: 'hdfc',
        status: paymentStatus,
        amount,
        refunded: false,
        razorpayOrderId: orderId,
        remainingAmount,
        gatewayResponse: gatewayResponseSnapshot,
        ...(gatewayResponse?.txn_id ? { razorpayPaymentId: gatewayResponse.txn_id } : {}),
      } as any,
    });

    return NextResponse.json({
      bookingId: booking.id,
      bookingStatus,
      payment: updatedPayment,
      paymentResult,
      gatewayStatus,
      statusCandidates,
      refreshed: true,
    });
  } catch (error) {
    console.error('[HDFC Refresh] Error refreshing payment status:', error);
    return NextResponse.json({ error: 'Failed to refresh payment status' }, { status: 500 });
  }
}