import { NextRequest, NextResponse } from 'next/server';
import { buildHdfcGatewayResponseSnapshot } from '@/lib/hdfcOrderStatusLog';
import prisma from '@/lib/prisma';
import { buildNotificationData, sendBookingCancelledNotification } from '@/lib/bookingNotifications';
import { calculateAndDistributeCommissions } from '@/lib/commissionCalculation';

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

async function queueCommissionCalculation(bookingId: string, source: string) {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: {
        id: true,
        totalPrice: true,
        experience: { select: { hostId: true } },
        event: { select: { hostId: true } },
      },
    });

    const hostId = booking?.experience?.hostId || booking?.event?.hostId || null;
    const totalAmount = Number(booking?.totalPrice || 0);

    if (!hostId || !Number.isFinite(totalAmount) || totalAmount <= 0) {
      console.warn('[HDFC Webhook] Skipping commission calculation - missing host/amount', {
        bookingId,
        source,
        hostId,
        totalAmount,
      });
      return;
    }

    calculateAndDistributeCommissions(bookingId, totalAmount, hostId).catch((err) => {
      console.error('[HDFC Webhook] Commission calculation failed:', err);
    });
  } catch (error) {
    console.error('[HDFC Webhook] Failed to queue commission calculation:', error);
  }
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

    // NEW FLOW: Check for PendingOrder first
    const pendingOrder = await prisma.pendingOrder.findUnique({
      where: { orderId: order_id },
    });

    // Also check for existing booking (retry/duplicate webhook case)
    let booking = await prisma.booking.findFirst({
      where: { razorpayOrderId: order_id },
      include: { payment: true },
    });

    if (!pendingOrder && !booking) {
      console.log('[HDFC Webhook] No PendingOrder or Booking found for order:', order_id);
      // Still return 200 to acknowledge receipt
      return NextResponse.json({ received: true, message: 'Order not found' });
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
        hasPendingOrder: !!pendingOrder,
        hasBooking: !!booking,
      });
    }

    // PAYMENT SUCCESS: Create booking if doesn't exist
    if (paymentResult === 'success') {
      if (!booking && pendingOrder) {
        // NEW FLOW: Create booking from PendingOrder data
        const bookingData = pendingOrder.bookingData as any;
        const totalPrice = Number(pendingOrder.amount || 0);
        const normalizedAmount = parseWebhookAmount(amountRaw, totalPrice);

        const bookingType = bookingData.experienceId
          ? 'experience'
          : bookingData.eventId
            ? 'event'
            : 'package';

        console.log('[HDFC Webhook] Creating new booking from PendingOrder:', {
          orderId: order_id,
          bookingType,
          amount: normalizedAmount,
          totalPrice,
        });

        booking = await prisma.booking.create({
          data: {
            userId: bookingData.userId,
            ...(bookingData.experienceId && { experienceId: bookingData.experienceId }),
            ...(bookingData.eventId && { eventId: Number(bookingData.eventId) }),
            ...(bookingData.packageId && { packageId: bookingData.packageId }),
            date: bookingData.date ? new Date(bookingData.date) : new Date(),
            time: bookingData.time || 'To be confirmed',
            participants: bookingData.participants || 1,
            totalPrice,
            status: 'CONFIRMED',
            razorpayOrderId: order_id,
          },
          include: { payment: true },
        });

        // Create payment record
        const gatewayResponseSnapshot = buildHdfcGatewayResponseSnapshot({
          source: 'webhook',
          orderId: order_id,
          txnId: txn_id || null,
          status: statusRaw || null,
          amount: amountRaw || null,
          eventName: eventNameRaw || null,
          rawPayload: payload,
          existingGatewayResponse: null,
        });

        await prisma.payment.create({
          data: {
            bookingId: booking.id,
            paymentMethod: 'hdfc',
            status: 'PAID',
            amount: normalizedAmount,
            refunded: false,
            razorpayOrderId: order_id,
            paymentType: 'FULL',
            remainingAmount: 0,
            gatewayResponse: gatewayResponseSnapshot,
            ...(txn_id && { razorpayPaymentId: txn_id }),
          } as any,
        });

        // Delete PendingOrder
        await prisma.pendingOrder.delete({ where: { orderId: order_id } });

        console.log('[HDFC Webhook] Booking created successfully:', {
          bookingId: booking.id,
          orderId: order_id,
        });
      } else if (booking) {
        // RETRY/DUPLICATE: Booking already exists, just update payment
        const totalPrice = Number(booking.totalPrice || 0);
        const normalizedAmount = parseWebhookAmount(amountRaw, totalPrice);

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
            status: 'CONFIRMED',
            razorpayOrderId: order_id,
          },
        });

        await prisma.payment.upsert({
          where: { bookingId: booking.id },
          update: {
            paymentMethod: 'hdfc',
            status: 'PAID',
            amount: normalizedAmount,
            razorpayOrderId: order_id,
            remainingAmount: 0,
            gatewayResponse: gatewayResponseSnapshot,
            ...(txn_id && { razorpayPaymentId: txn_id }),
          } as any,
          create: {
            bookingId: booking.id,
            paymentMethod: 'hdfc',
            status: 'PAID',
            amount: normalizedAmount,
            refunded: false,
            razorpayOrderId: order_id,
            paymentType: 'FULL',
            remainingAmount: 0,
            gatewayResponse: gatewayResponseSnapshot,
            ...(txn_id && { razorpayPaymentId: txn_id }),
          } as any,
        });

        console.log('[HDFC Webhook] Booking payment updated (retry/duplicate):', {
          bookingId: booking.id,
          orderId: order_id,
        });
      }

      if (booking?.id) {
        void queueCommissionCalculation(booking.id, 'webhook');
      }
    }

    // PAYMENT CANCELLED/FAILED: Delete PendingOrder if exists
    if ((paymentResult === 'cancelled' || paymentResult === 'pending') && pendingOrder) {
      await prisma.pendingOrder.delete({ where: { orderId: order_id } });
      console.log('[HDFC Webhook] PendingOrder deleted for cancelled/failed payment:', {
        orderId: order_id,
      });
    }

    // No cancelled booking notifications needed - we don't create bookings until payment succeeds

    console.log('[HDFC Webhook] Processed:', {
      requestId,
      bookingId: booking?.id,
      orderId: order_id,
      paymentResult,
      gatewayStatus: normalizedStatus,
      eventName: normalizedEvent,
    });

    // Always return 200 to acknowledge receipt
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('[HDFC Webhook] Error:', error);
    // Return non-200 so HDFC retries transient failures as per webhook contract.
    return NextResponse.json({ error: 'Processing error' }, { status: 500 });
  }
}
