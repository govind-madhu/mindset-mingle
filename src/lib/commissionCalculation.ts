import { prisma } from "./prisma";
import {
    calculateBookingFinance,
    extractPaymentGatewayFee,
    isPaidPaymentStatus,
    isRefundedPayment,
} from "./bookingFinance";

interface CommissionEntry {
    userId: string;
    sourceUserId: string;
    netAmount: number;
    roleLevel: string;
}

/**
 * Calculates and creates finance/commission records for a booking.
 *
 * Business rule:
 * - User.commissionPercentage on a HOST is MiMi's platform commission rate.
 * - Host payout is gross booking value x (100 - host commission %) / 100.
 * - Location Head commission is calculated from commissionable net revenue,
 *   not from the full customer booking value.
 * - Country Head, affiliate, and paid-ad deductions are intentionally excluded
 *   from this commission version.
 */
export async function calculateAndDistributeCommissions(
    bookingId: string,
    totalAmount: number,
    hostId: string
) {
    try {
        console.log('[Commission] Starting calculation:', { bookingId, totalAmount, hostId });

        if (!bookingId || !hostId || !Number.isFinite(totalAmount) || totalAmount <= 0) {
            console.warn('[Commission] Invalid parameters:', { bookingId, hostId, totalAmount });
            return;
        }

        const booking = await prisma.booking.findUnique({
            where: { id: bookingId },
            include: {
                experience: {
                    include: {
                        location: true,
                    },
                },
                event: {
                    include: {
                        location: true,
                    },
                },
                payment: true,
            },
        });

        if (!booking) {
            console.error("[Commission] Booking not found for commission calculation:", bookingId);
            return;
        }

        if (booking.status === "CANCELLED") {
            console.log('[Commission] Skipping cancelled booking:', bookingId);
            return;
        }

        if (booking.payment && !isPaidPaymentStatus(booking.payment.status)) {
            console.log('[Commission] Skipping unpaid booking:', {
                bookingId,
                paymentStatus: booking.payment.status,
            });
            return;
        }

        if (booking.payment && isRefundedPayment(booking.payment.status, booking.payment.refunded)) {
            console.log('[Commission] Skipping refunded booking:', {
                bookingId,
                paymentStatus: booking.payment.status,
                refunded: booking.payment.refunded,
            });
            return;
        }

        const existingForBooking = await prisma.commission.count({ where: { bookingId } });
        if (existingForBooking > 0) {
            console.log('[Commission] Skipping - commissions already exist for booking:', bookingId);
            return;
        }

        const location = booking.experience?.location || booking.event?.location;

        const [host, adminUser] = await Promise.all([
            prisma.user.findUnique({
                where: { id: hostId },
                select: { commissionPercentage: true },
            }),
            prisma.user.findFirst({
                where: { role: { name: "ADMIN" } },
                select: { id: true },
            }),
        ]);

        const locationPartnerId = location?.locationHeadId || null;
        const locationPartner = locationPartnerId
            ? await prisma.user.findUnique({
                  where: { id: locationPartnerId },
                  select: { id: true, commissionPercentage: true },
              })
            : null;

        const finance = calculateBookingFinance({
            grossBookingValue: totalAmount,
            hostPlatformCommissionPercent: host?.commissionPercentage,
            hasLocationHead: Boolean(locationPartner?.id),
            locationHeadCommissionPercent: locationPartner?.commissionPercentage,
            paymentGatewayFee: extractPaymentGatewayFee(booking.payment?.gatewayResponse),
        });

        const entries: CommissionEntry[] = [];
        const addNet = (userId: string, netAmount: number, roleLevel: string) => {
            if (!userId) return;
            if (!Number.isFinite(netAmount) || netAmount <= 0) return;
            entries.push({
                userId,
                sourceUserId: hostId,
                netAmount,
                roleLevel,
            });
        };

        addNet(hostId, finance.hostPayoutAmount, "HOST");

        if (locationPartner?.id) {
            addNet(locationPartner.id, finance.locationHeadCommissionAmount, "LOCATION_HEAD");
        }

        if (adminUser?.id) {
            addNet(adminUser.id, finance.mimiRetainedAmount, "ADMIN");
        } else if (finance.mimiRetainedAmount > 0) {
            console.error("[Commission] Admin user not found for retained platform commission:", {
                bookingId,
                retainedAmount: finance.mimiRetainedAmount,
            });
        }

        console.log('[Commission] Creating commission records:', {
            bookingId,
            entriesCount: entries.length,
            totalAllocated: entries.reduce((sum, e) => sum + e.netAmount, 0),
            finance,
        });

        for (const entry of entries) {
            await prisma.commission.create({
                data: {
                    userId: entry.userId,
                    bookingId,
                    amount: finance.grossBookingValue,
                    commissionAmount: entry.netAmount,
                    roleLevel: entry.roleLevel,
                    status: "PENDING",
                    sourceUserId: entry.sourceUserId,
                },
            });
            console.log('[Commission] Created:', {
                userId: entry.userId,
                roleLevel: entry.roleLevel,
                netAmount: entry.netAmount,
            });
        }

        console.log('[Commission] Calculation complete for booking:', bookingId);
    } catch (error) {
        console.error("[Commission] Error calculating and distributing commissions:", error);
        console.error("[Commission] Error details:", { bookingId, totalAmount, hostId });
    }
}
