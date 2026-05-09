import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getHdfcClient, getRazorpayClient } from '@/lib/paymentGateway';
import { buildNotificationData, sendPaymentStatusNotification } from '@/lib/bookingNotifications';
export const dynamic = "force-dynamic";


const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { status, refundAmount } = body;

    // Validate status
    if (!['pending', 'paid', 'paid_advance', 'refunded', 'PENDING', 'PAID', 'PAID_ADVANCE', 'REFUNDED'].includes(status)) {
      return NextResponse.json(
        { error: 'Invalid payment status' },
        { status: 400 }
      );
    }

    // Decode user from auth-token cookie
    let userId: string | undefined = undefined;
    let userRole: string | undefined = undefined;
    let userCountryId: string | undefined = undefined;
    let userLocationIds: string[] = [];

    try {
      const cookieHeader = request.headers.get('cookie') || '';
      const token = cookieHeader
        .split(';')
        .map((c) => c.trim())
        .find((c) => c.startsWith('auth-token='))
        ?.split('=')[1];
      if (token) {
        const jwt = await import('jsonwebtoken');
        const decoded: any = jwt.verify(token, process.env.JWT_SECRET!);
        userId = decoded?.userId;
      }
    } catch {}

    if (userId) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { role: { select: { name: true } } },
      });
      userRole = user?.role?.name;
      userCountryId = user?.locationCountryId || undefined;
      userLocationIds = user?.locationIds || [];
    }

    // Check if the payment exists
    const existingPayment = await prisma.payment.findUnique({
      where: {
        id: params.id,
      },
      include: {
        booking: {
          include: {
            experience: {
              select: {
                hostId: true,
                countryId: true,
                locationId: true,
              }
            },
            event: {
              select: {
                hostId: true,
                location: {
                  select: { countryId: true, id: true }
                }
              }
            }
          }
        }
      }
    });

    if (!existingPayment) {
      return NextResponse.json(
        { error: 'Payment not found' },
        { status: 404 }
      );
    }

    // HOST cannot process refunds
    if (userRole === 'HOST') {
      return NextResponse.json(
        { error: 'Hosts are not authorized to process refunds' },
        { status: 403 }
      );
    }

    // Role-based permission check for refunds
    if (userRole === 'SUBLOCATION_PARTNER') {
      // SUBLOCATION_PARTNER can only process refunds in their locations
      const booking = existingPayment.booking;
      const isInLocation = 
        (booking.experience && userLocationIds.includes(booking.experience.locationId)) ||
        (booking.event && userLocationIds.includes(booking.event.location.id));
      
      if (!isInLocation) {
        return NextResponse.json(
          { error: 'You do not have permission to process this refund' },
          { status: 403 }
        );
      }
    } else if (userRole === 'COUNTRY_HEAD') {
      // COUNTRY_HEAD can only process refunds in their country
      const booking = existingPayment.booking;
      const isInCountry = 
        (booking.experience && booking.experience.countryId === userCountryId) ||
        (booking.event && booking.event.location.countryId === userCountryId);
      
      if (!isInCountry) {
        return NextResponse.json(
          { error: 'You do not have permission to process this refund' },
          { status: 403 }
        );
      }
    }
    // ADMIN has full access

    // Normalize status to lowercase for database
    const normalizedStatus = status.toLowerCase();

    if (normalizedStatus === 'refunded') {
      const amountToRefund = refundAmount ? Number(refundAmount) : Number(existingPayment.amount || 0);

      if (!Number.isFinite(amountToRefund) || amountToRefund <= 0) {
        return NextResponse.json(
          { error: 'Invalid refund amount' },
          { status: 400 }
        );
      }

      if (amountToRefund > Number(existingPayment.amount || 0)) {
        return NextResponse.json(
          { error: 'Refund amount cannot exceed paid amount' },
          { status: 400 }
        );
      }

      const method = String(existingPayment.paymentMethod || '').toLowerCase();
      const externalOrderId = existingPayment.razorpayOrderId || existingPayment.booking?.razorpayOrderId;

      if (method.includes('razorpay')) {
        if (!existingPayment.razorpayPaymentId) {
          return NextResponse.json(
            { error: 'Missing Razorpay payment id for refund' },
            { status: 400 }
          );
        }

        const { client: razorpay } = getRazorpayClient();
        await razorpay.payments.refund(existingPayment.razorpayPaymentId, {
          amount: Math.round(amountToRefund * 100),
        });
      } else if (method.includes('hdfc')) {
        if (!externalOrderId) {
          return NextResponse.json(
            { error: 'Missing HDFC order id for refund' },
            { status: 400 }
          );
        }

        // HDFC refunds via Basic Auth API
        // Note: HDFC SmartGateway refunds are typically handled via dashboard or need to be implemented
        // For now, log the refund request and mark as refunded in database
        console.log('[HDFC Refund] Manual refund required for order:', externalOrderId, 'amount:', amountToRefund);
        
        // TODO: Implement HDFC refund API endpoint when available
        // const hdfcConfig = getHdfcClient();
        // const refundResponse = await fetch(`${hdfcConfig.baseUrl}/refunds`, {
        //   method: 'POST',
        //   headers: getHdfcAuthHeaders(hdfcConfig),
        //   body: JSON.stringify({
        //     order_id: externalOrderId,
        //     amount: amountToRefund.toFixed(2),
        //     unique_request_id: `rf_${Date.now()}`,
        //   }),
        // });
      }
    }

    // Update the payment status
    const updatedPayment = await prisma.payment.update({
      where: {
        id: params.id,
      },
      data: {
        status: normalizedStatus,
        refunded: normalizedStatus === 'refunded',
      },
      include: {
        booking: {
          include: {
            experience: {
              select: {
                id: true,
                title: true,
              },
            },
            event: {
              select: {
                id: true,
                title: true,
              }
            },
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
      },
    });

    // Send payment status notification
    try {
      const notifData = buildNotificationData(updatedPayment.booking as any);
      // override payment status with the one we just set
      notifData.paymentStatus = normalizedStatus;
      sendPaymentStatusNotification(notifData).catch(err =>
        console.error('[admin/payments] Payment notification failed:', err)
      );
    } catch (notifErr) {
      console.error('[admin/payments] Failed to build payment notification:', notifErr);
    }

    return NextResponse.json(updatedPayment);
  } catch (error) {
    console.error('Error updating payment status:', error);
    return NextResponse.json(
      { error: 'Failed to update payment status' },
      { status: 500 }
    );
  }
} 