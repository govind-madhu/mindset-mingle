import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function buildReceiptNumber(bookingId: string, paymentCreatedAt?: Date | string | null) {
  const date = paymentCreatedAt ? new Date(paymentCreatedAt) : new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const suffix = String(bookingId || '').replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase();
  return `MMR-${y}${m}${d}-${suffix || 'NA'}`;
}

function escapeHtml(input: unknown) {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const bookingId = params.id;
    if (!bookingId) {
      return NextResponse.json({ error: 'Booking id is required' }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        payment: true,
        user: true,
        experience: true,
        package: true,
        event: true,
      },
    });

    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    const payment = booking.payment;
    const amount = Number(payment?.amount ?? booking.totalPrice ?? 0);
    const currency = 'INR';
    const orderNumber = booking.razorpayOrderId || payment?.razorpayOrderId || 'N/A';
    const receiptNumber = buildReceiptNumber(booking.id, payment?.createdAt || booking.createdAt);

    const payload = {
      receiptNumber,
      bookingId: booking.id,
      orderNumber,
      amount,
      currency,
      bookingStatus: booking.status,
      paymentStatus: payment?.status || 'PENDING',
      paymentMethod: payment?.paymentMethod || 'N/A',
      paymentDate: payment?.createdAt || booking.createdAt,
      customerName: booking.user ? `${booking.user.firstName || ''} ${booking.user.lastName || ''}`.trim() : 'Guest',
      customerEmail: booking.user?.email || '',
      itemName: booking.event?.title || booking.experience?.title || booking.package?.name || 'Booking',
      participants: booking.participants,
    };

    const format = (new URL(request.url).searchParams.get('format') || 'html').toLowerCase();
    if (format === 'json') {
      return NextResponse.json(payload);
    }

    const amountText = `${currency} ${amount.toFixed(2)}`;
    const paymentDateText = new Date(payload.paymentDate).toLocaleString('en-IN');

    const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Receipt ${escapeHtml(receiptNumber)}</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif; background: #f8fafc; margin: 0; padding: 24px; color: #0f172a; }
      .wrap { max-width: 760px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
      .head { background: #0f766e; color: #fff; padding: 18px 24px; display: flex; justify-content: space-between; align-items: center; }
      .title { font-weight: 700; font-size: 20px; margin: 0; }
      .meta { font-size: 12px; opacity: 0.9; }
      .body { padding: 24px; }
      table { width: 100%; border-collapse: collapse; }
      td { padding: 10px 0; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
      td:first-child { color: #475569; width: 220px; }
      .amount { font-size: 28px; font-weight: 800; color: #0f766e; }
      .actions { padding: 16px 24px 24px; }
      button { background: #0f766e; color: #fff; border: none; border-radius: 8px; padding: 10px 14px; font-weight: 600; cursor: pointer; }
      @media print { body { background: #fff; padding: 0; } .wrap { border: none; border-radius: 0; } .actions { display: none; } }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="head">
        <h1 class="title">Payment Receipt</h1>
        <div class="meta">Receipt No: ${escapeHtml(receiptNumber)}</div>
      </div>
      <div class="body">
        <div class="amount">${escapeHtml(amountText)}</div>
        <table>
          <tr><td>Order Number</td><td>${escapeHtml(orderNumber)}</td></tr>
          <tr><td>Booking Reference</td><td>${escapeHtml(payload.bookingId)}</td></tr>
          <tr><td>Item</td><td>${escapeHtml(payload.itemName)}</td></tr>
          <tr><td>Participants</td><td>${escapeHtml(payload.participants)}</td></tr>
          <tr><td>Payment Status</td><td>${escapeHtml(payload.paymentStatus)}</td></tr>
          <tr><td>Booking Status</td><td>${escapeHtml(payload.bookingStatus)}</td></tr>
          <tr><td>Payment Method</td><td>${escapeHtml(payload.paymentMethod)}</td></tr>
          <tr><td>Payment Date</td><td>${escapeHtml(paymentDateText)}</td></tr>
          <tr><td>Customer</td><td>${escapeHtml(payload.customerName)}</td></tr>
          <tr><td>Email</td><td>${escapeHtml(payload.customerEmail)}</td></tr>
        </table>
      </div>
      <div class="actions">
        <button onclick="window.print()">Print / Save PDF</button>
      </div>
    </div>
  </body>
</html>`;

    return new NextResponse(html, {
      status: 200,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
      },
    });
  } catch (error) {
    console.error('[receipt] Error generating receipt:', error);
    return NextResponse.json({ error: 'Failed to generate receipt' }, { status: 500 });
  }
}
