import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { buildHdfcGatewayResponseSnapshot } from '@/lib/hdfcOrderStatusLog';
import prisma from '@/lib/prisma';
import { getAppBaseUrl, getHdfcClient, getHdfcOrderStatus } from '@/lib/paymentGateway';
import { buildNotificationData, sendBookingCancelledNotification, sendBookingConfirmedNotification } from '@/lib/bookingNotifications';
import { calculateAndDistributeCommissions } from '@/lib/commissionCalculation';

export const dynamic = 'force-dynamic';

function isReturnDebugEnabled() {
  return String(process.env.HDFC_RETURN_DEBUG || '').toLowerCase() === 'true';
}

function summarize(value: unknown) {
  try {
    const text = JSON.stringify(value || {});
    if (text.length <= 4000) return text;
    return `${text.slice(0, 4000)}... [truncated ${text.length - 4000} chars]`;
  } catch {
    return '[unserializable]';
  }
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
      console.warn('[hdfc-return] Skipping commission calculation - missing host/amount', {
        bookingId,
        source,
        hostId,
        totalAmount,
      });
      return;
    }

    calculateAndDistributeCommissions(bookingId, totalAmount, hostId).catch((err) => {
      console.error('[hdfc-return] Commission calculation failed:', err);
    });
  } catch (error) {
    console.error('[hdfc-return] Failed to queue commission calculation:', error);
  }
}

type CallbackParams = Record<string, string>;

function getResponseKey() {
  return process.env.HDFC_RESPONSE_KEY || process.env.RESPONSE_KEY || '';
}

function percentEncode(value: string) {
  return encodeURIComponent(value)
    .replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}

async function getCallbackParams(request: NextRequest): Promise<CallbackParams> {
  const url = new URL(request.url);
  const params: CallbackParams = {};

  for (const [key, value] of url.searchParams.entries()) {
    params[key] = value;
  }

  const contentType = request.headers.get('content-type') || '';
  if (!contentType || request.method === 'GET') {
    return params;
  }

  const clonedRequest = request.clone();

  if (contentType.includes('application/json')) {
    const body = await clonedRequest.json().catch(() => ({}));
    for (const [key, value] of Object.entries(body || {})) {
      if (value !== undefined && value !== null) {
        params[key] = String(value);
      }
    }
    return params;
  }

  const form = await clonedRequest.formData().catch(() => null);
  if (form) {
    for (const [key, value] of form.entries()) {
      params[key] = typeof value === 'string' ? value : value.name;
    }
  }

  return params;
}

function verifyHdfcResponseSignature(callbackParams: CallbackParams) {
  const responseKey = getResponseKey();
  const signature = callbackParams.signature || callbackParams.SIGNATURE || '';
  const algorithm = callbackParams.signature_algorithm || callbackParams.SIGNATURE_ALGORITHM || '';

  if (!signature) {
    return {
      responseKeyConfigured: Boolean(responseKey),
      signaturePresent: false,
      verified: null as boolean | null,
      algorithm: algorithm || null,
      canonicalPayload: null as string | null,
      encodedCanonicalPayload: null as string | null,
      generatedSignature: null as string | null,
    };
  }

  if (!responseKey) {
    return {
      responseKeyConfigured: false,
      signaturePresent: true,
      verified: false,
      algorithm: algorithm || null,
      canonicalPayload: null,
      encodedCanonicalPayload: null,
      generatedSignature: null,
    };
  }

  const filteredEntries = Object.entries(callbackParams)
    .filter(([key]) => {
      const normalized = key.toLowerCase();
      return normalized !== 'signature' && normalized !== 'signature_algorithm';
    })
    .map(([key, value]) => [percentEncode(String(key)), percentEncode(String(value))] as const)
    .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey));

  const canonicalPayload = filteredEntries
    .map(([key, value]) => `${key}=${value}`)
    .join('&');

  const encodedCanonicalPayload = percentEncode(canonicalPayload);

  const generatedHexFromEncoded = crypto
    .createHmac('sha256', responseKey)
    .update(encodedCanonicalPayload)
    .digest('hex');

  const generatedBase64FromEncoded = crypto
    .createHmac('sha256', responseKey)
    .update(encodedCanonicalPayload)
    .digest('base64');

  // Compatibility variant: some integrations sign canonical payload directly (without full-string percent-encoding).
  const generatedHexFromCanonical = crypto
    .createHmac('sha256', responseKey)
    .update(canonicalPayload)
    .digest('hex');

  const generatedBase64FromCanonical = crypto
    .createHmac('sha256', responseKey)
    .update(canonicalPayload)
    .digest('base64');

  const encodedHexFromEncoded = percentEncode(generatedHexFromEncoded);
  const encodedBase64FromEncoded = percentEncode(generatedBase64FromEncoded);
  const encodedHexFromCanonical = percentEncode(generatedHexFromCanonical);
  const encodedBase64FromCanonical = percentEncode(generatedBase64FromCanonical);

  const normalizedReceivedSignature = String(signature).trim();
  const decodedReceivedSignature = (() => {
    try {
      return decodeURIComponent(normalizedReceivedSignature);
    } catch {
      return normalizedReceivedSignature;
    }
  })();

  const expectedSignatures = new Set([
    generatedHexFromEncoded,
    generatedBase64FromEncoded,
    generatedHexFromCanonical,
    generatedBase64FromCanonical,
    encodedHexFromEncoded,
    encodedBase64FromEncoded,
    encodedHexFromCanonical,
    encodedBase64FromCanonical,
  ]);

  const verified =
    expectedSignatures.has(normalizedReceivedSignature) ||
    expectedSignatures.has(decodedReceivedSignature);

  return {
    responseKeyConfigured: true,
    signaturePresent: true,
    verified,
    algorithm: algorithm || null,
    canonicalPayload,
    encodedCanonicalPayload,
    generatedSignature: generatedBase64FromEncoded,
    generatedSignatures: {
      base64_from_encoded: generatedBase64FromEncoded,
      hex_from_encoded: generatedHexFromEncoded,
      base64_from_canonical: generatedBase64FromCanonical,
      hex_from_canonical: generatedHexFromCanonical,
    },
  };
}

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

function getBookingReturnFallbackPath(booking: { eventId?: number | null; experienceId?: string | null }) {
  if (booking?.eventId) {
    return `/event/${booking.eventId}`;
  }

  if (booking?.experienceId) {
    return `/experiences/${booking.experienceId}`;
  }

  return '/booking/confirmation';
}

function getPaymentResult(status: string) {
  const normalized = String(status || '').toUpperCase();

  if (normalized === 'CHARGED' || normalized === 'CAPTURED' || normalized === 'COD_INITIATED') {
    return 'success';
  }

  if (
    normalized === 'AUTHORIZING' ||
    normalized === 'AUTHORIZED' ||
    normalized === 'PENDING' ||
    normalized === 'PENDING_VBV' ||
    normalized === 'NEW' ||
    normalized === 'CREATED' ||
    normalized === 'TO_BE_CHARGED'
  ) {
    return 'pending';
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

  switch (status) {
    case 'CHARGED':
    case 'CAPTURED':
    case 'COD_INITIATED':
      return 'success';
    case 'AUTHORIZING':
    case 'AUTHORIZED':
    case 'PENDING':
    case 'PENDING_VBV':
    case 'CREATED':
    case 'NEW':
    case 'TO_BE_CHARGED':
      return 'pending';
    case 'AUTHORIZATION_FAILED':
    case 'AUTHENTICATION_FAILED':
    case 'CANCELLED':
    case 'CANCELLED_BY_USER':
    case 'USER_ABORTED':
    case 'ABORTED':
    case 'FAILED':
      return 'cancelled';
    default:
      return 'pending';
  }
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

function getCallbackResultHint(callbackParams: CallbackParams) {
  const pairs = Object.entries(callbackParams);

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

  if (haystack.includes('STATUS=CHARGED') || haystack.includes('STATUS=CAPTURED')) {
    return 'success';
  }

  if (haystack.includes('AUTHORIZING') || haystack.includes('AUTHORIZED')) {
    return 'pending';
  }

  return null;
}

function classifyFromGatewayPayload(payload: unknown) {
  try {
    const text = JSON.stringify(payload || {}).toUpperCase();

    if (!text) return null;

    if (
      text.includes('"STATUS":"CHARGED"') ||
      text.includes('"STATUS":"CAPTURED"') ||
      text.includes('"STATUS":"COD_INITIATED"')
    ) {
      return 'success';
    }

    if (
      text.includes('"STATUS":"AUTHORIZING"') ||
      text.includes('"STATUS":"AUTHORIZED"') ||
      text.includes('"STATUS":"PENDING"') ||
      text.includes('"STATUS":"PENDING_VBV"')
    ) {
      return 'pending';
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

function extractOrderId(callbackParams: CallbackParams) {
  return callbackParams.order_id || callbackParams.orderId || callbackParams.orderid || '';
}

async function processHdfcReturn(request: NextRequest) {
  const returnDebug = isReturnDebugEnabled();
  const callbackParams = await getCallbackParams(request);
  const orderId = extractOrderId(callbackParams);
  const appBase = getAppBaseUrl();
  const requestedReturnPath = getSafeReturnPath(request, appBase);
  const signatureVerification = verifyHdfcResponseSignature(callbackParams);

  if (!orderId) {
    // HDFC sometimes omits order_id on user-aborted payments. Try to find booking
    // from any identifier in the callback (e.g. merchant_id, txn_id) so the
    // confirmation page can still display the booking state.
    const anyTxnId = callbackParams.txn_id || callbackParams.txnId || '';
    let fallbackBooking = anyTxnId
      ? await prisma.booking.findFirst({
          where: { payment: { razorpayPaymentId: anyTxnId } },
          select: { id: true, razorpayOrderId: true },
        })
      : null;

    const redirectUrl = new URL(requestedReturnPath, appBase);
    if (fallbackBooking) {
      redirectUrl.searchParams.set('bookingId', fallbackBooking.id);
      if (fallbackBooking.razorpayOrderId) {
        redirectUrl.searchParams.set('orderId', fallbackBooking.razorpayOrderId);
      }
    }
    redirectUrl.searchParams.set('paymentResult', 'cancelled');
    redirectUrl.searchParams.set('paymentStatus', 'MISSING_ORDER_ID');
    redirectUrl.searchParams.set('paymentGateway', 'HDFC');
    return NextResponse.redirect(redirectUrl);
  }

  const hdfcConfig = getHdfcClient();

  // Look for pending order first (new flow - no booking exists until payment succeeds)
  const pendingOrder = await prisma.pendingOrder.findUnique({
    where: { orderId },
  });

  // Also check if booking already exists (for retries/webhooks)
  let booking = await prisma.booking.findFirst({
    where: { razorpayOrderId: orderId },
    include: { payment: true },
  });

  if (!pendingOrder && !booking) {
    const redirectUrl = new URL(requestedReturnPath, appBase);
    redirectUrl.searchParams.set('orderId', orderId);
    redirectUrl.searchParams.set('paymentResult', 'cancelled');
    redirectUrl.searchParams.set('paymentStatus', 'ORDER_NOT_FOUND');
    redirectUrl.searchParams.set('paymentGateway', 'HDFC');
    return NextResponse.redirect(redirectUrl);
  }

  const returnPath = requestedReturnPath;

  // Fetch order status from HDFC using Basic Auth API
  const statusResponse = await getHdfcOrderStatus(hdfcConfig, orderId);
  const { resolvedStatus: status, candidates: statusCandidates } = resolveGatewayStatus(statusResponse);
  const incomingAmount = Number(statusResponse?.amount || 0);
  const txnId = statusResponse?.txn_id
    || callbackParams.txn_id
    || callbackParams.txnId
    || callbackParams.transaction_id
    || '';
  const callbackHint = signatureVerification.verified === false
    ? null
    : getCallbackResultHint(callbackParams);
  // Prefer authoritative order status from HDFC API over callback hints.
  // Callback hint is only used if gateway status field is missing.
  const derivedResult = status ? getPaymentResult(status) : (callbackHint || 'pending');
  const paymentResult = derivedResult === 'success'
    ? 'success'
    : derivedResult === 'cancelled'
      ? 'cancelled'
      : 'pending';

  console.log('[hdfc-return] order status resolved', {
    orderId,
    status,
    statusCandidates,
    callbackStatus: callbackParams.status || callbackParams.order_status || callbackParams.txn_status || null,
    callbackHint,
    signatureVerified: signatureVerification.verified,
    paymentResult,
  });

  if (returnDebug) {
    console.log('[hdfc-return][debug] status payload', {
      orderId,
      statusResponse: summarize(statusResponse),
      callbackParams: summarize(callbackParams),
      statusCandidates: summarize(statusCandidates),
      signatureVerification: {
        responseKeyConfigured: signatureVerification.responseKeyConfigured,
        signaturePresent: signatureVerification.signaturePresent,
        verified: signatureVerification.verified,
        algorithm: signatureVerification.algorithm,
        canonicalPayload: signatureVerification.canonicalPayload,
        encodedCanonicalPayload: signatureVerification.encodedCanonicalPayload,
        generatedSignature: signatureVerification.generatedSignature,
        generatedSignatures: (signatureVerification as any).generatedSignatures || null,
      },
    });
  }

  // NEW FLOW: Handle payment based on whether booking already exists or needs to be created
  
  // If payment succeeded and no booking exists yet, create it from PendingOrder
  if (paymentResult === 'success' && !booking && pendingOrder) {
    try {
      const bookingData = pendingOrder.bookingData as any;
      const totalPrice = Number(bookingData.totalAmount || pendingOrder.amount);
      const paidAmount = Math.min(totalPrice, incomingAmount || pendingOrder.amount);
      const paymentOption = String(bookingData.paymentOption || '').toLowerCase();
      const isAdvance = paymentOption === 'advance';
      
      // Create the booking
      booking = await prisma.booking.create({
        data: {
          userId: String(bookingData.userId),
          experienceId: bookingData.experienceId || null,
          eventId: bookingData.eventId ? Number(bookingData.eventId) : null,
          packageId: bookingData.packageId || null,
          date: bookingData.date ? new Date(bookingData.date) : new Date(),
          time: bookingData.time || '12:00',
          participants: Number(bookingData.participants) || 1,
          status: 'CONFIRMED',
          totalPrice,
          razorpayOrderId: orderId,
        },
        include: { payment: true },
      });

      // Determine payment status
      const remainingAmount = totalPrice - paidAmount;
      let paymentStatus = 'PAID';
      if (remainingAmount > 0 && isAdvance) {
        paymentStatus = 'PAID_ADVANCE';
      }

      // Create payment record
      await prisma.payment.create({
        data: {
          bookingId: booking.id,
          amount: paidAmount,
          paymentMethod: 'hdfc',
          status: paymentStatus,
          refunded: false,
          razorpayOrderId: orderId,
          razorpayPaymentId: txnId || undefined,
          paymentType: isAdvance ? 'ADVANCE' : 'FULL',
          remainingAmount: Math.max(0, remainingAmount),
          gatewayResponse: buildHdfcGatewayResponseSnapshot({
            source: 'return_callback',
            orderId,
            txnId: txnId || null,
            status: statusResponse?.status ? String(statusResponse.status) : null,
            amount: statusResponse?.amount,
            callbackParams,
            statusCandidates,
            orderStatusResponse: statusResponse as Record<string, unknown>,
            signatureVerified: signatureVerification.verified,
            existingGatewayResponse: null,
          }),
        } as any,
      });

      // Delete pending order
      await prisma.pendingOrder.delete({ where: { orderId } });

      console.log('[hdfc-return] Created booking from pending order:', booking.id);
    } catch (e) {
      console.error('[hdfc-return] Failed to create booking from pending order:', e);
      const redirectUrl = new URL(returnPath, appBase);
      redirectUrl.searchParams.set('orderId', orderId);
      redirectUrl.searchParams.set('paymentResult', 'error');
      redirectUrl.searchParams.set('paymentStatus', 'BOOKING_CREATION_FAILED');
      redirectUrl.searchParams.set('paymentGateway', 'HDFC');
      return NextResponse.redirect(redirectUrl);
    }
  }
  
  // If payment cancelled/failed, delete pending order
  if ((paymentResult === 'cancelled' || paymentResult === 'pending') && pendingOrder) {
    try {
      await prisma.pendingOrder.delete({ where: { orderId } });
      console.log('[hdfc-return] Deleted pending order for cancelled/failed payment');
    } catch (e) {
      console.error('[hdfc-return] Failed to delete pending order:', e);
    }
  }

  // If booking exists (success case or retry), update it
  if (booking && paymentResult === 'success') {
    const gatewayResponseSnapshot = buildHdfcGatewayResponseSnapshot({
      source: 'return_callback',
      orderId,
      txnId: txnId || null,
      status: statusResponse?.status ? String(statusResponse.status) : null,
      amount: statusResponse?.amount,
      callbackParams,
      statusCandidates,
      orderStatusResponse: statusResponse as Record<string, unknown>,
      signatureVerified: signatureVerification.verified,
      existingGatewayResponse: booking.payment?.gatewayResponse,
    });

    await prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: 'CONFIRMED',
        razorpayOrderId: orderId,
      } as any,
    });

    await prisma.payment.upsert({
      where: { bookingId: booking.id },
      update: {
        gatewayResponse: gatewayResponseSnapshot,
        ...(txnId && { razorpayPaymentId: txnId }),
      } as any,
      create: {
        bookingId: booking.id,
        amount: Number(booking.totalPrice || 0),
        paymentMethod: 'hdfc',
        status: 'PAID',
        refunded: false,
        razorpayOrderId: orderId,
        remainingAmount: 0,
        gatewayResponse: gatewayResponseSnapshot,
        ...(txnId && { razorpayPaymentId: txnId }),
      } as any,
    });

    void queueCommissionCalculation(booking.id, 'return_callback');
  }

  // Send notification for confirmed bookings
  if (paymentResult === 'success' && booking) {
    try {
      const fullBooking = await prisma.booking.findUnique({
        where: { id: booking.id },
        include: {
          user: { select: { email: true, firstName: true, lastName: true } },
          experience: {
            select: {
              title: true, paymentMethod: true,
              host: { select: { email: true, firstName: true, lastName: true } },
            },
          },
          event: {
            select: {
              title: true, paymentMethod: true,
              host: { select: { email: true, firstName: true, lastName: true } },
            },
          },
          payment: { select: { amount: true, status: true } },
        },
      });
      if (fullBooking) {
        const notifData = buildNotificationData(fullBooking as any);
        sendBookingConfirmedNotification(notifData).catch(err =>
          console.error('[hdfc-return] Notification send failed:', err)
        );
      }
    } catch (notifErr) {
      console.error('[hdfc-return] Failed to build notification:', notifErr);
    }
  }

  // No cancelled booking notifications needed since we don't create bookings until payment succeeds

  // Build redirect URL - redirect back to experience/event page if possible, otherwise use returnPath
  let finalReturnPath = returnPath;
  if (booking) {
    if (booking.experienceId) {
      finalReturnPath = `/experiences/${booking.experienceId}`;
    } else if (booking.eventId) {
      finalReturnPath = `/event/${booking.eventId}`;
    }
  }

  const redirectUrl = new URL(finalReturnPath, appBase);
  if (booking) {
    redirectUrl.searchParams.set('bookingId', booking.id);
  }
  redirectUrl.searchParams.set('orderId', orderId);
  redirectUrl.searchParams.set('paymentGateway', 'HDFC');
  redirectUrl.searchParams.set('paymentResult', paymentResult);
  redirectUrl.searchParams.set('paymentStatus', status);
  return NextResponse.redirect(redirectUrl);
}

async function buildErrorRedirect(request: NextRequest) {
  const appBase = getAppBaseUrl();
  const returnPath = getSafeReturnPath(request, appBase);
  const redirectUrl = new URL(returnPath, appBase);

  // Best-effort: extract orderId from URL or form params to populate confirmation page.
  try {
    const url = new URL(request.url);
    const rawOrderId =
      url.searchParams.get('order_id') ||
      url.searchParams.get('orderId') ||
      '';
    if (rawOrderId) {
      redirectUrl.searchParams.set('orderId', rawOrderId);
      const booking = await prisma.booking.findFirst({
        where: { razorpayOrderId: rawOrderId },
        select: { id: true },
      });
      if (booking) {
        redirectUrl.searchParams.set('bookingId', booking.id);
      }
    }
  } catch {
    // ignore — best effort only
  }

  redirectUrl.searchParams.set('paymentResult', 'cancelled');
  redirectUrl.searchParams.set('paymentStatus', 'CALLBACK_FAILED');
  redirectUrl.searchParams.set('paymentGateway', 'HDFC');
  return NextResponse.redirect(redirectUrl);
}

export async function GET(request: NextRequest) {
  try {
    return await processHdfcReturn(request);
  } catch (error) {
    console.error('[hdfc-return] GET failed:', error);
    return buildErrorRedirect(request);
  }
}

export async function POST(request: NextRequest) {
  try {
    return await processHdfcReturn(request);
  } catch (error) {
    console.error('[hdfc-return] POST failed:', error);
    return buildErrorRedirect(request);
  }
}
