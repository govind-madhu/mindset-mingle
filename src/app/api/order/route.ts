import { NextRequest, NextResponse } from "next/server";
import prisma from '@/lib/prisma';
import { getAppBaseUrl, getHdfcClient, getRazorpayClient, getSelectedPaymentGateway, createHdfcSession } from '@/lib/paymentGateway';
import { calculateAndDistributeCommissions } from '@/lib/commissionCalculation';
export const dynamic = "force-dynamic";

export type OrderRequestBody = {
    amount: number;
    currency: string;
    bookingData?: any;
}

export async function POST(request: NextRequest) {
    let bookingId: string | null = null;
    try {
        const { amount, currency, bookingData }: OrderRequestBody = await request.json();
        if (amount === undefined || amount === null || !currency) {
            return NextResponse.json({ error: "Amount and currency are required" }, { status: 400 });
        }

        const selectedGateway = getSelectedPaymentGateway();
        let hdfcCtx: ReturnType<typeof getHdfcClient> | null = null;
        let razorpayCtx: ReturnType<typeof getRazorpayClient> | null = null;

        const rollbackPendingBooking = async () => {
            if (!bookingId) return;
            try {
                await prisma.payment.deleteMany({ where: { bookingId } });
                await prisma.booking.delete({ where: { id: bookingId } });
                console.log('[order] Rolled back pending booking after gateway setup failure:', bookingId);
            } catch (rollbackError) {
                console.error('[order] Failed to roll back pending booking', rollbackError);
            } finally {
                bookingId = null;
            }
        };

        // Validate gateway configuration upfront for paid bookings
        if (Number(amount) > 0) {
            if (selectedGateway === 'HDFC') {
                hdfcCtx = getHdfcClient();
            } else {
                razorpayCtx = getRazorpayClient();
            }
        }

        const ensureEventCapacity = async (eventId: number, requestedParticipants: number) => {
            const evt = await prisma.event.findUnique({
                where: { id: eventId },
                select: { id: true, maxParticipants: true },
            });
            if (!evt) {
                return { ok: false, status: 404, error: "Event not found" };
            }

            const agg = await prisma.booking.aggregate({
                where: {
                    eventId,
                    status: { in: ["PENDING", "CONFIRMED", "COMPLETED"] as any },
                },
                _sum: { participants: true },
            });

            const booked = Number(agg._sum.participants || 0);
            const remaining = Math.max(0, Number(evt.maxParticipants || 0) - booked);
            if (requestedParticipants > remaining) {
                return {
                    ok: false,
                    status: 409,
                    error: remaining <= 0 ? "Booking full" : `Only ${remaining} slot(s) remaining`,
                    remaining,
                };
            }
            return { ok: true, remaining };
        };

        // If bookingData contains userId, create a pending booking record first so we can link it to the Razorpay order via the receipt
        if (bookingData && bookingData.userId) {
            try {
                // Capacity guard for events (prevents paying for sold-out events)
                const eventId = bookingData.eventId ? Number(bookingData.eventId) : null;
                if (eventId) {
                    const requested = Math.max(1, Number(bookingData.participants) || 1);
                    const cap = await ensureEventCapacity(eventId, requested);
                    if (!cap.ok) {
                        return NextResponse.json(
                            { error: (cap as any).error || "Booking full", remaining: (cap as any).remaining ?? 0 },
                            { status: (cap as any).status || 409 }
                        );
                    }
                }

                console.log('[order] Creating pending booking with data:', bookingData);
                const created = await prisma.booking.create({
                    data: {
                        userId: String(bookingData.userId),
                        experienceId: bookingData.experienceId || null,
                        eventId: bookingData.eventId ? Number(bookingData.eventId) : null,
                        packageId: bookingData.packageId || null,
                        date: bookingData.date ? new Date(bookingData.date) : new Date(),
                        time: bookingData.time || '',
                        participants: Number(bookingData.participants) || 1,
                        status: amount === 0 ? 'CONFIRMED' : 'PENDING',
                        totalPrice: bookingData.totalAmount ? Number(bookingData.totalAmount) : (amount === 0 ? 0 : undefined),
                    },
                });
                bookingId = created.id;
                console.log('[order] Created pending booking:', bookingId);

                await prisma.payment.upsert({
                    where: { bookingId },
                    update: {
                        amount: Number(amount) || 0,
                        paymentMethod: selectedGateway === 'HDFC' ? 'hdfc' : 'razorpay',
                        status: amount === 0 ? 'PAID' : 'PENDING',
                        refunded: false,
                    } as any,
                    create: {
                        bookingId,
                        amount: Number(amount) || 0,
                        paymentMethod: selectedGateway === 'HDFC' ? 'hdfc' : 'razorpay',
                        status: amount === 0 ? 'PAID' : 'PENDING',
                        refunded: false,
                    } as any,
                });
            } catch (e) {
                console.error('[order] Failed to create pending booking', e);
                // proceed without booking mapping
                bookingId = null;
            }
        }

        if (amount === 0) {
            if (bookingId) {
                const hostId =
                    bookingData?.hostId ||
                    (bookingData?.experienceId
                        ? (await prisma.experience.findUnique({
                              where: { id: String(bookingData.experienceId) },
                              select: { hostId: true },
                          }))?.hostId
                        : bookingData?.eventId
                        ? (await prisma.event.findUnique({
                              where: { id: Number(bookingData.eventId) },
                              select: { hostId: true },
                          }))?.hostId
                        : null);
                const totalAmount = Number(bookingData?.totalAmount || 0);
                if (hostId && totalAmount > 0) {
                    calculateAndDistributeCommissions(bookingId, totalAmount, hostId).catch((err) => {
                        console.error('[order] Commission calculation error for free booking:', err);
                    });
                }
                console.log('[order] Processed free booking successfully:', bookingId);
                return NextResponse.json({ ok: true, bookingId, freeBooking: true, gateway: selectedGateway });
            } else {
                return NextResponse.json({ error: "Booking data missing or free booking creation failed" }, { status: 400 });
            }
        }

        if (selectedGateway === 'HDFC') {
            const hdfcConfig = hdfcCtx || getHdfcClient();
            const orderId = `MM${Date.now()}`;
            const returnTo = typeof bookingData?.returnTo === 'string' ? bookingData.returnTo : '';
            
            // Construct base URL from request headers (more reliable in Cloud Run)
            const host = request.headers.get('host') || '';
            const protocol = request.headers.get('x-forwarded-proto') || 'https';
            const baseUrl = host ? `${protocol}://${host}` : getAppBaseUrl();
            
            const returnUrl = new URL('/api/order/hdfc/return', baseUrl);

            if (returnTo) {
                returnUrl.searchParams.set('returnTo', returnTo);
            }
            if (bookingId) {
                returnUrl.searchParams.set('bookingId', bookingId);
            }

            try {
                // Create HDFC session using Basic Auth API
                const sessionResponse = await createHdfcSession(hdfcConfig, {
                    order_id: orderId,
                    amount: Number(amount).toFixed(2),
                    payment_page_client_id: hdfcConfig.paymentPageClientId,
                    customer_id: bookingData?.userId ? String(bookingData.userId) : '',
                    customer_email: bookingData?.customerEmail || undefined,
                    customer_phone: bookingData?.customerPhone || undefined,
                    action: 'paymentPage',
                    return_url: returnUrl.toString(),
                    currency: currency || 'INR',
                });

                if (bookingId) {
                    await prisma.booking.update({
                        where: { id: bookingId },
                        data: { razorpayOrderId: orderId } as any,
                    });

                    await prisma.payment.update({
                        where: { bookingId },
                        data: { razorpayOrderId: orderId } as any,
                    });
                }

                const redirectUrl = sessionResponse?.payment_links?.web;
                if (!redirectUrl) {
                    return NextResponse.json({ error: 'HDFC payment session created but no redirect URL returned' }, { status: 502 });
                }

                return NextResponse.json({
                    ok: true,
                    gateway: 'HDFC',
                    orderId,
                    bookingId,
                    redirectUrl,
                });
            } catch (hdfcError: any) {
                console.error('[order] HDFC API error:', hdfcError);
                await rollbackPendingBooking();
                return NextResponse.json({ 
                    error: 'Failed to create HDFC payment session. Please try again.' 
                }, { status: 502 });
            }
        }

        const { client: razorpay, keyId } = razorpayCtx || getRazorpayClient();
        const options = {
            amount: amount * 100,
            currency: currency || 'INR',
            receipt: bookingId ? String(bookingId) : `receipt#${Math.random() * 1000000}`,
        };

        console.log('[order] Creating Razorpay order with options:', options);
        const order = await razorpay.orders.create(options);
        console.log('[order] Created Razorpay order:', order.id, 'with receipt:', order.receipt);

        if (bookingId) {
            try {
                await prisma.booking.update({ where: { id: bookingId }, data: { razorpayOrderId: order.id } as any });
                await prisma.payment.update({ where: { bookingId }, data: { razorpayOrderId: order.id } as any });
                console.log('[order] Updated booking', bookingId, 'with gateway orderId:', order.id);
            } catch (e) {
                console.error('[order] Failed to update booking after order creation', e);
            }
        }

        return NextResponse.json({ order, keyId, bookingId, gateway: 'RAZORPAY' });
    } catch (error) {
        console.error(error);
        if (bookingId) {
            try {
                await prisma.payment.deleteMany({ where: { bookingId } });
                await prisma.booking.delete({ where: { id: bookingId } });
            } catch (rollbackError) {
                console.error('[order] Failed to clean up booking after order creation error', rollbackError);
            }
        }
        const message = error instanceof Error ? error.message : 'Something went wrong';

        if (
            message.includes('Missing HDFC gateway env vars') ||
            message.includes('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET')
        ) {
            return NextResponse.json({ error: message }, { status: 400 });
        }

        return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
}
