import { NextRequest, NextResponse } from 'next/server';
import { buildHdfcGatewayResponseSnapshot } from '@/lib/hdfcOrderStatusLog';
import prisma from '@/lib/prisma';
import { buildNotificationData, sendBookingCancelledNotification } from '@/lib/bookingNotifications';

export const dynamic = 'force-dynamic';

type PaymentResult = 'success' | 'cancelled' | 'pending';

function isWebhookDebugEnabled() {
  return String(process.env.HDFC_WEBHOOK_DEBUG || '').toLowerCase() === 'true';
}

function maskAuthorization(authHeader: string | null) {
  if (!authHeader) return null;
  if (!authHeader.startsWith('Basic ')) return '[present]';
  return 'Basic [redacted]';
}

function summarizePayload(payload: any) {
  try {
    const text = JSON.stringify(payload || {});
    if (text.length <= 4000) return text;
    return `${text.slice(0, 4000)}... [truncated ${text.length - 4000} chars]`;
  } catch {
    return '[unserializable payload]';
  }
}

function getByPaths(payload: any, paths: string[]) {
  for (const path of paths) {
    const value = path
      .split('.')
      .reduce((acc: any, key: string) => (acc && acc[key] !== undefined ? acc[key] : undefined), payload);
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      return value;
    }
  }
  return undefined;
}

function normalizeStatusText(value: unknown) {
  return String(value || '').trim().toUpperCase();
}

function classifyPaymentResult(statusText: string, eventText: string, payload: any): PaymentResult {
  const status = normalizeStatusText(statusText);
  const event = normalizeStatusText(eventText);

  if (
    status === 'CHARGED' ||
    status === 'CAPTURED' ||
    status === 'COD_INITIATED' ||
    event.includes('CHARGED') ||
    event.includes('CAPTURED') ||
    event.includes('COD_INITIATED')
  ) {
    return 'success';
  }

  if (
    status === 'AUTHORIZING' ||
    status === 'AUTHORIZED' ||
    status === 'PENDING' ||
    status === 'PENDING_VBV' ||
    status === 'NEW' ||
    status === 'CREATED' ||
    status === 'TO_BE_CHARGED' ||
    event.includes('AUTHORIZ') ||
    event.includes('PENDING')
  ) {
    return 'pending';
  }

  if (
    status.includes('CANCEL') ||
    status.includes('ABORT') ||
    status.includes('FAIL') ||
    status.includes('DECLIN') ||
    status === 'AUTHENTICATION_FAILED' ||
    status === 'AUTHORIZATION_FAILED' ||
    event.includes('FAILED') ||
    event.includes('CANCEL') ||
    event.includes('ABORT')
  ) {
    return 'cancelled';
  }

  // Fallback to payload scan only when explicit fields don't classify the result.
  const text = JSON.stringify(payload || {}).toUpperCase();
  if (
    text.includes('AUTHENTICATION_FAILED') ||
    text.includes('AUTHORIZATION_FAILED') ||
    text.includes('CANCEL') ||
    text.includes('ABORT') ||
    text.includes('DECLIN') ||
    text.includes('FAIL')
  ) {
    return 'cancelled';
  }

  return 'pending';
}

function parseWebhookAmount(rawAmount: unknown, bookingAmount?: number | null) {
  if (rawAmount === undefined || rawAmount === null) return bookingAmount ?? 0;

  const parsed = Number(rawAmount);
  if (!Number.isFinite(parsed) || parsed <= 0) return bookingAmount ?? 0;

  if (!bookingAmount || bookingAmount <= 0) return parsed;

  // Some gateways send amount in minor units; accept either if it matches booking amount.
  if (Math.abs(parsed - bookingAmount) < 0.01) return parsed;
  if (Math.abs(parsed / 100 - bookingAmount) < 0.01) return parsed / 100;

  // Amount mismatch: keep booked amount and log for investigation.
  console.warn('[HDFC Webhook] Amount mismatch, preserving booking amount', {
    webhookAmount: parsed,
    bookingAmount,
  });
  return bookingAmount;
}

/**
 * HDFC SmartGateway Webhook Handler
 * Receives asynchronous payment notifications from HDFC
 * Configured in HDFC Dashboard: Settings → Webhook
 * 
 * Authentication: Basic Auth with username:password from Dashboard
 */
export async function POST(request: NextRequest) {
  try {
    const webhookDebug = isWebhookDebugEnabled();
    const requestId = `hdfcwh_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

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
    const rawPayloadText = await request.text();
    const payload = (() => {
      try {
        return rawPayloadText ? JSON.parse(rawPayloadText) : {};
      } catch {
        return {};
      }
    })();

    if (webhookDebug) {
      console.log('[HDFC Webhook][debug] Received webhook request', {
        requestId,
        method: request.method,
        url: request.url,
        contentType: request.headers.get('content-type') || null,
        userAgent: request.headers.get('user-agent') || null,
        xForwardedFor: request.headers.get('x-forwarded-for') || null,
        authorization: maskAuthorization(authHeader),
        rawPayloadLength: rawPayloadText.length,
        payloadPreview: summarizePayload(payload),
      });
    } else {
      console.log('[HDFC Webhook] Received event', { requestId });
    }

    const order_id = String(
      getByPaths(payload, [
        'order_id',
        'orderId',
        'order.order_id',
        'order.id',
        'content.order.order_id',
        'content.order.id',
        'data.order_id',
        'payload.order_id',
      ]) || ''
    );

    const statusRaw = getByPaths(payload, [
      'status',
      'order_status',
      'order.status',
      'transaction_status',
      'txn_status',
      'content.order.status',
      'data.status',
    ]);

    const eventNameRaw = getByPaths(payload, [
      'event_name',
      'event',
      'name',
      'type',
      'eventName',
    ]);

    const amountRaw = getByPaths(payload, [
      'amount',
      'txn_amount',
      'transaction_amount',
      'order.amount',
      'content.order.amount',
      'data.amount',
    ]);

    const txn_id = String(
      getByPaths(payload, [
        'txn_id',
        'txnId',
        'transaction_id',
        'payment_id',
        'content.transaction.txn_id',
        'data.txn_id',
      ]) || ''
    );

    if (!order_id) {
      console.error('[HDFC Webhook] Missing order_id in payload');
      // Return 200 to avoid pointless retries for malformed payloads.
      return NextResponse.json({ received: true, message: 'Missing order_id' });
    }

    // Find booking by order ID
    const booking = await prisma.booking.findFirst({
      where: { razorpayOrderId: order_id },
      include: { payment: true },
    });

    if (!booking) {
      console.log('[HDFC Webhook] Booking not found for order:', order_id);
      // Still return 200 to acknowledge receipt
      return NextResponse.json({ received: true, message: 'Booking not found' });
    }

    const normalizedStatus = normalizeStatusText(statusRaw);
    const normalizedEvent = normalizeStatusText(eventNameRaw);
    const paymentResult = classifyPaymentResult(normalizedStatus, normalizedEvent, payload);

    if (webhookDebug) {
      console.log('[HDFC Webhook][debug] Parsed fields', {
        requestId,
        order_id,
        statusRaw,
        eventNameRaw,
        amountRaw,
        txn_id,
        normalizedStatus,
        normalizedEvent,
        paymentResult,
      });
    }

    const existingPaymentType = (booking.payment as any)?.paymentType || 'FULL';
    const existingPaid = Number(booking.payment?.amount || 0);
    const existingStatus = String(booking.payment?.status || '').toUpperCase();
    const hasCapturedPaymentBeforeCurrentAttempt =
      existingPaid > 0 && ['PAID', 'PAID_ADVANCE', 'PARTIALLY_PAID'].includes(existingStatus);
    const hasAdvanceAlreadyPaid =
      existingPaymentType === 'ADVANCE' &&
      existingPaid > 0 &&
      existingStatus !== 'PENDING' &&
      existingStatus !== 'CANCELLED';

    let bookingStatus: 'PENDING' | 'CONFIRMED' | 'CANCELLED' =
      paymentResult === 'success' ? 'CONFIRMED' : paymentResult === 'cancelled' ? 'CANCELLED' : 'PENDING';

    const totalPrice = Number(booking.totalPrice || 0);
    const normalizedAmount = parseWebhookAmount(amountRaw, 0);
    const isDuplicateTxn = Boolean(
      txn_id && String(booking.payment?.razorpayPaymentId || '') === String(txn_id)
    );

    let paidAmount = existingPaid;
    let paymentStatus: string = paymentResult === 'cancelled' ? 'CANCELLED' : 'PENDING';
    let remainingAmount = Number(((booking.payment as any)?.remainingAmount ?? Math.max(totalPrice - existingPaid, 0)));

    if (paymentResult === 'success') {
      const resolvedIncomingAmount = normalizedAmount > 0 ? normalizedAmount : existingPaid;
      const shouldAccumulate = !isDuplicateTxn && hasCapturedPaymentBeforeCurrentAttempt;
      const tentativePaid = isDuplicateTxn
        ? existingPaid
        : shouldAccumulate
          ? existingPaid + resolvedIncomingAmount
          : resolvedIncomingAmount;
      paidAmount = totalPrice > 0 ? Math.min(totalPrice, tentativePaid) : tentativePaid;
      remainingAmount = totalPrice > 0 ? Math.max(0, Number((totalPrice - paidAmount).toFixed(2))) : 0;

      if (remainingAmount <= 0) {
        paymentStatus = 'PAID';
        remainingAmount = 0;
      } else if (existingPaymentType === 'ADVANCE' && paidAmount > 0) {
        paymentStatus = 'PAID_ADVANCE';
      } else {
        paymentStatus = 'PENDING';
      }
    } else if (paymentResult === 'cancelled') {
      paidAmount = existingPaid;
      if (hasAdvanceAlreadyPaid) {
        bookingStatus = booking.status === 'CONFIRMED' ? 'CONFIRMED' : 'PENDING';
        paymentStatus = existingStatus === 'PARTIALLY_PAID' ? 'PARTIALLY_PAID' : 'PAID_ADVANCE';
      }
    } else {
      // Indeterminate/pending result — preserve advance-paid state if applicable
      paidAmount = existingPaid;
      if (hasAdvanceAlreadyPaid) {
        bookingStatus = booking.status === 'CONFIRMED' ? 'CONFIRMED' : 'PENDING';
        paymentStatus = existingStatus === 'PARTIALLY_PAID' ? 'PARTIALLY_PAID' : 'PAID_ADVANCE';
      }
    }

    const gatewayResponseSnapshot = buildHdfcGatewayResponseSnapshot({
      source: 'webhook',
      orderId: order_id,
      txnId: txn_id || null,
      status: statusRaw || null,
      amount: amountRaw || null,
      eventName: eventNameRaw || null,
      rawPayload: payload,
      existingGatewayResponse: booking.payment?.gatewayResponse,
    });

    await prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: bookingStatus,
        razorpayOrderId: order_id,
      } as any,
    });

    await prisma.payment.upsert({
      where: { bookingId: booking.id },
      update: {
        paymentMethod: 'hdfc',
        status: paymentStatus,
        amount: paidAmount,
        refunded: false,
        razorpayOrderId: order_id,
        remainingAmount,
        gatewayResponse: gatewayResponseSnapshot,
        ...(txn_id && { razorpayPaymentId: txn_id }),
      } as any,
      create: {
        bookingId: booking.id,
        paymentMethod: 'hdfc',
        status: paymentStatus,
        amount: paidAmount,
        refunded: false,
        razorpayOrderId: order_id,
        remainingAmount,
        gatewayResponse: gatewayResponseSnapshot,
        ...(txn_id && { razorpayPaymentId: txn_id }),
      } as any,
    });

    if (bookingStatus === 'CANCELLED' && booking.status !== 'CANCELLED') {
      try {
        const fullBooking = await prisma.booking.findUnique({
          where: { id: booking.id },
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
          const reason = normalizedStatus || normalizedEvent || 'Payment was cancelled or failed at the gateway.';
          sendBookingCancelledNotification(notifData, reason).catch(err =>
            console.error('[HDFC Webhook] Cancellation notification failed:', err)
          );
        }
      } catch (notifErr) {
        console.error('[HDFC Webhook] Failed to build cancellation notification:', notifErr);
      }
    }

    console.log('[HDFC Webhook] Updated:', {
      requestId,
      bookingId: booking.id,
      orderId: order_id,
      status: bookingStatus,
      paymentStatus,
      gatewayStatus: normalizedStatus,
      eventName: normalizedEvent,
      paymentResult,
    });

    // Always return 200 to acknowledge receipt
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('[HDFC Webhook] Error:', error);
    // Return non-200 so HDFC retries transient failures as per webhook contract.
    return NextResponse.json({ error: 'Processing error' }, { status: 500 });
  }
}
