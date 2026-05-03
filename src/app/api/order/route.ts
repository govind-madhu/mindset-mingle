import { NextRequest, NextResponse } from "next/server";
import prisma from '@/lib/prisma';
import { getAppBaseUrl, getHdfcClient, getRazorpayClient, getSelectedPaymentGateway, createHdfcSession } from '@/lib/paymentGateway';
import crypto from 'crypto';
export const dynamic = "force-dynamic";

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

function generateHdfcOrderId(): string {
    // HDFC constraints:
    // - < 21 chars
    // - alphanumeric only
    // - non-sequential
    return `MM${crypto.randomBytes(9).toString('hex').toUpperCase()}`; // 20 chars total
}

function resolveHdfcCustomerId(bookingData: any): string {
    const userId = bookingData?.userId ? String(bookingData.userId) : '';
    const email = bookingData?.customerEmail ? String(bookingData.customerEmail).trim().toLowerCase() : '';
    const phone = bookingData?.customerPhone ? String(bookingData.customerPhone).trim() : '';

    const source = [userId, email, phone].filter(Boolean).join('|');
    if (!source) {
        return `G${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
    }

    // Stable customer id per customer, alphanumeric and compact.
    const digest = crypto.createHash('sha256').update(source).digest('hex').toUpperCase();
    return `C${digest.slice(0, 19)}`; // 20 chars total
}

function getSafeReturnToFromReferer(request: NextRequest, baseUrl: string) {
    const referer = request.headers.get('referer') || '';
    if (!referer) return '/account/bookings';

    try {
        const appBase = new URL(baseUrl);
        const refUrl = new URL(referer);
        if (refUrl.origin !== appBase.origin) return '/account/bookings';
        return `${refUrl.pathname}${refUrl.search}${refUrl.hash}` || '/account/bookings';
    } catch {
        return '/account/bookings';
    }
}

export type OrderRequestBody = {
    amount: number;
    currency: string;
    bookingData?: any;
}

async function deriveBookingAmountFromDb(bookingData: any): Promise<number | null> {
    if (!bookingData) return null;

    const participants = Math.max(1, Number(bookingData.participants) || 1);

    if (bookingData.eventId) {
        const event = await prisma.event.findUnique({
            where: { id: Number(bookingData.eventId) },
            select: { price: true },
        });

        if (!event) throw new Error('Event not found for amount derivation');
        return Number(event.price || 0) * participants;
    }

    if (bookingData.packageId) {
        const pkg = await prisma.experiencePackage.findUnique({
            where: { id: String(bookingData.packageId) },
            select: { pricePerPerson: true },
        });

        if (!pkg) throw new Error('Package not found for amount derivation');
        return Number(pkg.pricePerPerson || 0) * participants;
    }

    if (bookingData.experienceId) {
        const exp = await prisma.experience.findUnique({
            where: { id: String(bookingData.experienceId) },
            select: { price: true },
        });

        if (!exp) throw new Error('Experience not found for amount derivation');
        return Number(exp.price || 0) * participants;
    }

    return null;
}

// Allowed range for advance percent: 5% – 100%
const MIN_ADVANCE_PERCENT = 0.05;
const MAX_ADVANCE_PERCENT = 1.0;

function deriveExpectedPayableAmount(totalAmount: number, bookingData: any): number {
    const option = String(bookingData?.paymentOption || 'full').trim().toLowerCase();

    if (option === 'advance') {
        // Env var takes priority (absolute server override)
        const envPercent = Number(process.env.ADVANCE_PAYMENT_PERCENT);
        if (Number.isFinite(envPercent) && envPercent >= MIN_ADVANCE_PERCENT && envPercent <= MAX_ADVANCE_PERCENT) {
            return Math.ceil(Number(totalAmount || 0) * envPercent);
        }

        // Client-sent advancePercent — accepted within safe bounds only
        const clientPercent = Number(bookingData?.advancePercent);
        const percent = Number.isFinite(clientPercent) && clientPercent >= MIN_ADVANCE_PERCENT && clientPercent <= MAX_ADVANCE_PERCENT
            ? clientPercent
            : 0.15;

        return Math.ceil(Number(totalAmount || 0) * percent);
    }

    return Math.ceil(Number(totalAmount || 0));
}

export async function POST(request: NextRequest) {
    try {
        const { amount, currency, bookingData }: OrderRequestBody = await request.json();
        if (amount === undefined || amount === null || !currency) {
            return NextResponse.json({ error: "Amount and currency are required" }, { status: 400 });
        }

        let effectiveAmount = Number(amount);
        if (!Number.isFinite(effectiveAmount) || effectiveAmount < 0) {
            return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });
        }

        // Security audit requirement: derive and validate amount from DB when booking context is provided.
        let derivedTotalAmount: number | null = null;
        if (bookingData && (bookingData.eventId || bookingData.experienceId || bookingData.packageId)) {
            const dbAmount = await deriveBookingAmountFromDb(bookingData);
            if (dbAmount !== null) {
                const roundedDbAmount = Number(dbAmount.toFixed(2));
                const expectedPayable = Number(deriveExpectedPayableAmount(roundedDbAmount, bookingData).toFixed(2));
                const roundedClientAmount = Number(effectiveAmount.toFixed(2));
                if (Math.abs(expectedPayable - roundedClientAmount) > 0.01) {
                    return NextResponse.json(
                        {
                            error: 'Amount validation failed',
                            expectedAmount: expectedPayable,
                        },
                        { status: 400 }
                    );
                }
                effectiveAmount = expectedPayable;
                derivedTotalAmount = roundedDbAmount;
            }
        }

        let bookingId: string | null = null;
        const selectedGateway = getSelectedPaymentGateway();
        let hdfcCtx: ReturnType<typeof getHdfcClient> | null = null;
        let razorpayCtx: ReturnType<typeof getRazorpayClient> | null = null;

        // Validate gateway configuration upfront for paid bookings
        if (Number(effectiveAmount) > 0) {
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
                        time: resolveBookingTime(bookingData.time, bookingData.date),
                        participants: Number(bookingData.participants) || 1,
                        status: effectiveAmount === 0 ? 'CONFIRMED' : 'PENDING',
                        totalPrice: derivedTotalAmount !== null ? derivedTotalAmount : effectiveAmount,
                    },
                });
                bookingId = created.id;
                console.log('[order] Created pending booking:', bookingId);

                const isAdvance = String(bookingData?.paymentOption || '').toLowerCase() === 'advance';
                const paymentTypeValue = isAdvance ? 'ADVANCE' : 'FULL';
                const remainingAmt = isAdvance && derivedTotalAmount !== null
                    ? Math.max(0, Number((derivedTotalAmount - effectiveAmount).toFixed(2)))
                    : 0;

                await prisma.payment.upsert({
                    where: { bookingId },
                    update: {
                        amount: Number(effectiveAmount) || 0,
                        paymentMethod: selectedGateway === 'HDFC' ? 'hdfc' : 'razorpay',
                        status: effectiveAmount === 0 ? 'PAID' : 'PENDING',
                        refunded: false,
                        paymentType: paymentTypeValue,
                        remainingAmount: remainingAmt,
                    } as any,
                    create: {
                        bookingId,
                        amount: Number(effectiveAmount) || 0,
                        paymentMethod: selectedGateway === 'HDFC' ? 'hdfc' : 'razorpay',
                        status: effectiveAmount === 0 ? 'PAID' : 'PENDING',
                        refunded: false,
                        paymentType: paymentTypeValue,
                        remainingAmount: remainingAmt,
                    } as any,
                });
            } catch (e) {
                console.error('[order] Failed to create pending booking or payment upsert:', e);
                console.error('[order] Error message:', (e as any)?.message);
                console.error('[order] Error type:', (e as any)?.constructor?.name);
                // proceed without booking mapping
                bookingId = null;
            }
        }

        if (effectiveAmount === 0) {
            if (bookingId) {
                console.log('[order] Processed free booking successfully:', bookingId);
                return NextResponse.json({ ok: true, bookingId, freeBooking: true, gateway: selectedGateway });
            } else {
                return NextResponse.json({ error: "Booking data missing or free booking creation failed" }, { status: 400 });
            }
        }

        if (selectedGateway === 'HDFC') {
            const hdfcConfig = hdfcCtx || getHdfcClient();
            const orderId = generateHdfcOrderId();
            const customerId = resolveHdfcCustomerId(bookingData);
            
            // Construct base URL from request headers (more reliable in Cloud Run)
            const host = request.headers.get('host') || '';
            const protocol = request.headers.get('x-forwarded-proto') || 'https';
            const baseUrl = host ? `${protocol}://${host}` : getAppBaseUrl();
            
            const returnUrl = new URL('/api/order/hdfc/return', baseUrl);
            returnUrl.searchParams.set('returnTo', getSafeReturnToFromReferer(request, baseUrl));

            try {
                // Create HDFC session using Basic Auth API
                const sessionResponse = await createHdfcSession(hdfcConfig, {
                    order_id: orderId,
                    amount: Number(effectiveAmount).toFixed(2),
                    payment_page_client_id: hdfcConfig.paymentPageClientId,
                    customer_id: customerId,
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
                return NextResponse.json({ 
                    error: 'Failed to create HDFC payment session. Please try again.' 
                }, { status: 502 });
            }
        }

        const { client: razorpay, keyId } = razorpayCtx || getRazorpayClient();
        const options = {
            amount: effectiveAmount * 100,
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