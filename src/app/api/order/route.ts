import Razorpay from "razorpay";
import { NextRequest, NextResponse } from "next/server";
import prisma from '@/lib/prisma';
export const dynamic = "force-dynamic";


const KEY_ID = process.env.RAZORPAY_KEY_ID || "rzp_test_RWmBtv1p2arUIw";
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || "wBb61X44SeWPNqmGu3iAv2uC";

if (!KEY_ID || !KEY_SECRET) {
    console.warn("Razorpay keys are not set in environment; falling back to test keys.");
}

const razorpay = new Razorpay({
    key_id: KEY_ID,
    key_secret: KEY_SECRET,
});

export type OrderRequestBody = {
    amount: number;
    currency: string;
    bookingData?: any;
}

export async function POST(request: NextRequest) {
    try {
        const { amount, currency, bookingData }: OrderRequestBody = await request.json();
        if (amount === undefined || amount === null || !currency) {
            return NextResponse.json({ error: "Amount and currency are required" }, { status: 400 });
        }

        let bookingId: string | null = null;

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
            } catch (e) {
                console.error('[order] Failed to create pending booking', e);
                // proceed without booking mapping
                bookingId = null;
            }
        }

        if (amount === 0) {
            if (bookingId) {
                console.log('[order] Processed free booking successfully:', bookingId);
                return NextResponse.json({ ok: true, bookingId, freeBooking: true });
            } else {
                return NextResponse.json({ error: "Booking data missing or free booking creation failed" }, { status: 400 });
            }
        }

        const options = {
            amount: amount * 100, // amount in the smallest currency unit
            currency: currency || 'INR',
            receipt: bookingId ? String(bookingId) : `receipt#${Math.random() * 1000000}`,
        };

        console.log('[order] Creating Razorpay order with options:', options);
        const order = await razorpay.orders.create(options);
        console.log('[order] Created Razorpay order:', order.id, 'with receipt:', order.receipt);

        // If we created a booking, update it with the razorpay order id
        if (bookingId) {
            try {
                await prisma.booking.update({ where: { id: bookingId }, data: { razorpayOrderId: order.id } as any });
                console.log('[order] Updated booking', bookingId, 'with razorpayOrderId:', order.id);
            } catch (e) {
                console.error('[order] Failed to update booking after order creation', e);
            }
        }

        // return the order along with the public key id for client-side checkout and bookingId when present
        console.log('[order] Returning order details with bookingId:', bookingId);
        return NextResponse.json({ order, keyId: KEY_ID, bookingId });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
}