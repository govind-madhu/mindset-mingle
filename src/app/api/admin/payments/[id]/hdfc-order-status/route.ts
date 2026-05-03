import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { cookies } from 'next/headers';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { buildHdfcGatewayResponseSnapshot, extractHdfcOrderStatusLog } from '@/lib/hdfcOrderStatusLog';
import { getHdfcClient, getHdfcOrderStatus } from '@/lib/paymentGateway';

export const dynamic = 'force-dynamic';

async function getRequestUserContext(request: Request) {
  let userId: string | undefined;
  let userRole: string | undefined;
  let userCountryId: string | undefined;
  let userLocationIds: string[] = [];

  try {
    const session = await getServerSession(authOptions);
    if (session?.user?.id) {
      userId = session.user.id;
    }
  } catch {}

  if (!userId) {
    try {
      const cookieStore = cookies();
      const userCookie = cookieStore.get('user');
      if (userCookie) {
        const user = JSON.parse(decodeURIComponent(userCookie.value));
        userId = user?.id;
      }
    } catch {}
  }

  if (!userId) {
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
        userId = decoded?.userId;
      }
    } catch {}
  }

  if (!userId) {
    return { userId, userRole, userCountryId, userLocationIds };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { role: { select: { name: true } } },
  });

  userRole = user?.role?.name;
  userCountryId = user?.locationCountryId || undefined;
  userLocationIds = user?.locationIds || [];

  return { userId, userRole, userCountryId, userLocationIds };
}

function canAccessPayment(payment: any, access: Awaited<ReturnType<typeof getRequestUserContext>>) {
  const { userRole, userCountryId, userLocationIds } = access;

  if (!userRole) {
    return false;
  }

  if (userRole === 'HOST') {
    return false;
  }

  if (userRole === 'ADMIN') {
    return true;
  }

  const booking = payment.booking;

  if (userRole === 'SUBLOCATION_PARTNER') {
    return Boolean(
      (booking.experience && userLocationIds.includes(booking.experience.locationId)) ||
      (booking.event && userLocationIds.includes(booking.event.location.id))
    );
  }

  if (userRole === 'COUNTRY_HEAD') {
    return Boolean(
      (booking.experience && booking.experience.countryId === userCountryId) ||
      (booking.event && booking.event.location.countryId === userCountryId)
    );
  }

  return true;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const access = await getRequestUserContext(request);

    if (!access.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payment = await prisma.payment.findUnique({
      where: { id: params.id },
      include: {
        booking: {
          include: {
            experience: {
              select: {
                hostId: true,
                countryId: true,
                locationId: true,
              },
            },
            event: {
              select: {
                hostId: true,
                location: {
                  select: { countryId: true, id: true },
                },
              },
            },
          },
        },
      },
    });

    if (!payment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }

    if (!canAccessPayment(payment, access)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const paymentMethod = String(payment.paymentMethod || '').toUpperCase();
    if (paymentMethod !== 'HDFC') {
      return NextResponse.json({ error: 'Order status logs are only available for HDFC payments' }, { status: 400 });
    }

    const orderId = payment.razorpayOrderId || payment.booking?.razorpayOrderId;
    if (!orderId) {
      return NextResponse.json({ error: 'Missing HDFC order id for this payment' }, { status: 400 });
    }

    const url = new URL(request.url);
    const refreshParam = url.searchParams.get('refresh');
    let orderStatusLog = extractHdfcOrderStatusLog(payment.gatewayResponse);
    const shouldRefresh = refreshParam === 'true' || (refreshParam !== 'false' && !orderStatusLog);

    if (shouldRefresh) {
      try {
        const latestOrderStatus = await getHdfcOrderStatus(getHdfcClient(), orderId);
        orderStatusLog = latestOrderStatus as Record<string, unknown>;

        const gatewayResponseSnapshot = buildHdfcGatewayResponseSnapshot({
          source: 'admin_order_status_log',
          orderId,
          txnId: latestOrderStatus?.txn_id ? String(latestOrderStatus.txn_id) : null,
          status: latestOrderStatus?.status ? String(latestOrderStatus.status) : null,
          amount: latestOrderStatus?.txn_amount || latestOrderStatus?.amount,
          orderStatusResponse: latestOrderStatus as Record<string, unknown>,
          existingGatewayResponse: payment.gatewayResponse,
        });

        await prisma.payment.update({
          where: { id: payment.id },
          data: {
            gatewayResponse: gatewayResponseSnapshot,
            ...(latestOrderStatus?.txn_id ? { razorpayPaymentId: String(latestOrderStatus.txn_id) } : {}),
          } as any,
        });
      } catch (error) {
        console.error('[admin/payments/hdfc-order-status] Failed to refresh order status:', error);

        if (!orderStatusLog) {
          return NextResponse.json({ error: 'Failed to fetch HDFC order status' }, { status: 502 });
        }
      }
    }

    if (!orderStatusLog) {
      return NextResponse.json({ error: 'No HDFC order status log found for this payment' }, { status: 404 });
    }

    return NextResponse.json(orderStatusLog);
  } catch (error) {
    console.error('[admin/payments/hdfc-order-status] Error:', error);
    return NextResponse.json({ error: 'Failed to load HDFC order status log' }, { status: 500 });
  }
}