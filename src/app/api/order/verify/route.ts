import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { calculateAndDistributeCommissions } from '@/lib/commissionCalculation';
import { getRazorpayClient } from '@/lib/paymentGateway';
import { buildNotificationData, sendBookingConfirmedNotification } from '@/lib/bookingNotifications';
import { getApiUser } from '@/lib/apiAuth';
export const dynamic = "force-dynamic";

type VerifyRequestBody = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  bookingData?: any;
};

function resolveBookingTime(inputTime: unknown, inputDate: unknown): string {
  const explicit = typeof inputTime === 'string' ? inputTime.trim() : '';
  if (explicit) return explicit;

  if (inputDate) {
    const d = new Date(String(inputDate));
    if (!Number.isNaN(d.getTime())) {
      const hh = d.getHours();
      const mm = d.getMinutes();
      if (!(hh === 0 && mm === 0)) {
        return d.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });
      }
    }
  }

  return 'To be confirmed';
}

export async function POST(request: NextRequest) {
  try {
    // Require authentication
    const user = await getApiUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Authentication required' },
        { status: 401 }
      );
    }

    const { client: razorpay } = getRazorpayClient();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingData }: VerifyRequestBody = await request.json();
    const selectedPaymentOption = String(bookingData?.paymentOption || '').toLowerCase();
    const resolvedPaymentStatus = selectedPaymentOption === 'advance' ? 'PARTIALLY_PAID' : 'PAID';

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET!;

    const generatedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (generatedSignature === razorpay_signature) {
      console.log('[verify] Payment signature verified for order', razorpay_order_id);

      const ensureEventCapacity = async (
        eventId: number,
        requestedParticipants: number,
        opts?: { excludeBookingId?: string }
      ) => {
        const evt = await prisma.event.findUnique({
          where: { id: eventId },
          select: { id: true, maxParticipants: true },
        });
        if (!evt) return { ok: false, status: 404, error: 'Event not found' };

        const agg = await prisma.booking.aggregate({
          where: {
            eventId,
            status: { in: ['PENDING', 'CONFIRMED', 'COMPLETED'] as any },
            ...(opts?.excludeBookingId ? { id: { not: opts.excludeBookingId } } : {}),
          } as any,
          _sum: { participants: true },
        });

        const booked = Number(agg._sum.participants || 0);
        const remaining = Math.max(0, Number(evt.maxParticipants || 0) - booked);
        if (requestedParticipants > remaining) {
          return {
            ok: false,
            status: 409,
            error: remaining <= 0 ? 'Booking full' : `Only ${remaining} slot(s) remaining`,
            remaining,
          };
        }
        return { ok: true, remaining };
      };

      // Try to fetch the Razorpay order to obtain the receipt (we stored bookingId in receipt when creating the order)
      try {
        const rOrder = await razorpay.orders.fetch(razorpay_order_id);
        const receipt = rOrder?.receipt;
        console.log('[verify] Razorpay order receipt:', receipt);

        if (receipt) {
          // attempt to find a booking with id equal to receipt
          try {
            const existingBooking = await prisma.booking.findUnique({
              where: { id: String(receipt) },
              include: { experience: true, event: true }
            });
            console.log('[verify] Found existing booking:', existingBooking ? `${existingBooking.id} (status: ${existingBooking.status})` : 'null');

            if (existingBooking) {
              // Capacity check before confirming (safety net; should usually be blocked at order creation)
              if (existingBooking.eventId) {
                const cap = await ensureEventCapacity(
                  Number(existingBooking.eventId),
                  Number(existingBooking.participants || 1),
                  { excludeBookingId: existingBooking.id }
                );
                if (!cap.ok) {
                  return NextResponse.json(
                    { error: (cap as any).error || 'Booking full', remaining: (cap as any).remaining ?? 0 },
                    { status: (cap as any).status || 409 }
                  );
                }
              }

              // update booking to confirmed
              console.log('[verify] Updating booking to CONFIRMED status');
              const resolvedBookingTime = resolveBookingTime(bookingData?.time, bookingData?.date);
              await prisma.booking.update({
                where: { id: existingBooking.id },
                data: {
                  status: 'CONFIRMED',
                  razorpayOrderId: razorpay_order_id,
                  ...(String(existingBooking.time || '').trim() ? {} : { time: resolvedBookingTime }),
                } as any
              });

              console.log('[verify] Upserting payment record');
              const paymentRecord = await prisma.payment.upsert({
                where: { bookingId: existingBooking.id },
                update: {
                  amount: Number(rOrder.amount) / 100 || 0,
                  paymentMethod: 'razorpay',
                  status: resolvedPaymentStatus,
                  refunded: false,
                  razorpayOrderId: razorpay_order_id,
                  razorpayPaymentId: razorpay_payment_id,
                } as any,
                create: {
                  bookingId: existingBooking.id,
                  amount: Number(rOrder.amount) / 100 || 0,
                  paymentMethod: 'razorpay',
                  status: resolvedPaymentStatus,
                  refunded: false,
                  razorpayOrderId: razorpay_order_id,
                  razorpayPaymentId: razorpay_payment_id,
                } as any,
              });

              // calculate commissions
              const hostId = existingBooking.experience?.hostId || existingBooking.event?.hostId;
              const totalAmount = existingBooking.totalPrice || (Number(rOrder.amount) / 100) || 0;
              if (hostId && totalAmount > 0) {
                console.log('[verify] Calculating commissions for booking', existingBooking.id);
                // Background calculation so it doesn't block verification response
                calculateAndDistributeCommissions(existingBooking.id, totalAmount, hostId).catch(err => {
                  console.error('[verify] Commission calculation error:', err);
                });
              }

              console.log('[verify] Payment verification complete. Booking:', existingBooking.id, 'Payment:', paymentRecord.id);

              // Send booking confirmed notification
              try {
                const fullBooking = await prisma.booking.findUnique({
                  where: { id: existingBooking.id },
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
                  const notifData = buildNotificationData(fullBooking as any, {
                    paymentOption: selectedPaymentOption,
                  });
                  sendBookingConfirmedNotification(notifData).catch(err =>
                    console.error('[verify] Notification send failed:', err)
                  );
                }
              } catch (notifErr) {
                console.error('[verify] Failed to build notification:', notifErr);
              }

              return NextResponse.json({ ok: true, bookingId: existingBooking.id });
            }
          } catch (e) {
            console.error('[verify] Error finding/updating booking from receipt', e);
          }
        }

        // Fallback: if client sent bookingData, persist that as a confirmed booking
        console.log('[verify] Attempting fallback booking creation with bookingData');
        if (bookingData && bookingData.userId) {
          try {
            // Capacity check for fallback creation
            const eventId = bookingData.eventId ? Number(bookingData.eventId) : null;
            if (eventId) {
              const requested = Math.max(1, Number(bookingData.participants) || 1);
              const cap = await ensureEventCapacity(eventId, requested);
              if (!cap.ok) {
                return NextResponse.json(
                  { error: (cap as any).error || 'Booking full', remaining: (cap as any).remaining ?? 0 },
                  { status: (cap as any).status || 409 }
                );
              }
            }

            console.log('[verify] Creating new booking with data:', bookingData);
            const createdBooking = await prisma.booking.create({
              data: {
                userId: String(bookingData.userId),
                experienceId: bookingData.experienceId || null,
                eventId: bookingData.eventId ? Number(bookingData.eventId) : null,
                packageId: bookingData.packageId || null,
                date: bookingData.date ? new Date(bookingData.date) : new Date(),
                time: resolveBookingTime(bookingData.time, bookingData.date),
                participants: Number(bookingData.participants) || 1,
                status: 'CONFIRMED',
                razorpayOrderId: razorpay_order_id,
                totalPrice: bookingData.totalAmount ? Number(bookingData.totalAmount) : undefined,
              } as any,
            });

            await prisma.payment.upsert({
              where: { bookingId: createdBooking.id },
              update: {
                amount: bookingData.payNowAmount ? Number(bookingData.payNowAmount) : 0,
                paymentMethod: 'razorpay',
                status: resolvedPaymentStatus,
                refunded: false,
                razorpayOrderId: razorpay_order_id,
                razorpayPaymentId: razorpay_payment_id,
              } as any,
              create: {
                bookingId: createdBooking.id,
                amount: bookingData.payNowAmount ? Number(bookingData.payNowAmount) : 0,
                paymentMethod: 'razorpay',
                status: resolvedPaymentStatus,
                refunded: false,
                razorpayOrderId: razorpay_order_id,
                razorpayPaymentId: razorpay_payment_id,
              } as any,
            });

            // calculate commissions
            let hostId: string | null = null;
            if (bookingData.experienceId) {
              const exp = await prisma.experience.findUnique({ where: { id: bookingData.experienceId } });
              hostId = exp?.hostId || null;
            } else if (bookingData.eventId) {
              const evt = await prisma.event.findUnique({ where: { id: Number(bookingData.eventId) } });
              hostId = evt?.hostId || null;
            }
            const totalAmount = bookingData.totalAmount ? Number(bookingData.totalAmount) : (Number(rOrder.amount) / 100 || 0);

            if (hostId && totalAmount > 0) {
              console.log('[verify] Calculating commissions for fallback booking', createdBooking.id);
              calculateAndDistributeCommissions(createdBooking.id, totalAmount, hostId).catch(err => {
                console.error('[verify] Commission calculation error (fallback):', err);
              });
            }

            console.log('[verify] Fallback booking created:', createdBooking.id);

            // Send booking confirmed notification
            try {
              const fullFallbackBooking = await prisma.booking.findUnique({
                where: { id: createdBooking.id },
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
              if (fullFallbackBooking) {
                const notifData = buildNotificationData(fullFallbackBooking as any, {
                  paymentOption: selectedPaymentOption,
                });
                sendBookingConfirmedNotification(notifData).catch(err =>
                  console.error('[verify] Fallback notification send failed:', err)
                );
              }
            } catch (notifErr) {
              console.error('[verify] Failed to build fallback notification:', notifErr);
            }

            return NextResponse.json({ ok: true, bookingId: createdBooking.id });
          } catch (e) {
            console.error('[verify] Error persisting booking/payment (fallback)', e);
            return NextResponse.json({ ok: true });
          }
        }

        // if nothing to persist, just return success for verification
        console.log('[verify] No booking to persist, returning success');
        return NextResponse.json({ ok: true });
      } catch (e) {
        console.error('[verify] Error fetching razorpay order during verification', e);
        // still return ok because signature matched
        return NextResponse.json({ ok: true });
      }
    }

    console.warn('Invalid payment signature', { razorpay_order_id, razorpay_payment_id });
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
