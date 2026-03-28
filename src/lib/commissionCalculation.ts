import { prisma } from "./prisma";

interface CommissionEntry {
    userId: string;
    sourceUserId: string;
    netAmount: number;
    roleLevel: string;
}

/**
 * Calculates and creates commission records for a booking using a geo hierarchy:
 * Host -> (Location Partner if present else Country Head else Admin).
 *
 * Cascading rule (child-driven):
 * - Host.commissionPercentage decides the amount that moves upward from the booking total.
 * - If Location Partner receives that amount, LocationPartner.commissionPercentage decides what portion
 *   of their earned amount moves up to Country Head (or Admin if Country Head missing).
 * - If Country Head receives any amount, CountryHead.commissionPercentage decides what portion
 *   moves up to Admin.
 *
 * @param bookingId - The ID of the booking to calculate commissions for.
 * @param totalAmount - The total booking amount.
 * @param hostId - The ID of the host for the experience/event.
 */
export async function calculateAndDistributeCommissions(
    bookingId: string,
    totalAmount: number,
    hostId: string
) {
    try {
        if (!bookingId || !hostId || !Number.isFinite(totalAmount) || totalAmount <= 0) return;

        const booking = await prisma.booking.findUnique({
            where: { id: bookingId },
            include: {
                experience: {
                    include: {
                        location: true,
                        country: true,
                    },
                },
                event: {
                    include: {
                        location: {
                            include: {
                                country: true,
                            },
                        },
                    },
                },
            },
        });

        if (!booking) {
            console.error("Booking not found for commission calculation");
            return;
        }

        const location = booking.experience?.location || booking.event?.location;
        const country = booking.experience?.country || booking.event?.location?.country;

        const [host, adminUser] = await Promise.all([
            prisma.user.findUnique({
                where: { id: hostId },
                select: { commissionPercentage: true },
            }),
            prisma.user.findFirst({
                where: { role: { name: "ADMIN" } },
                select: { id: true, commissionPercentage: true, role: { select: { name: true } } },
            }),
        ]);

        const adminId = adminUser?.id || null;
        if (!adminId) {
            console.error("Admin user not found for commission calculation");
            return;
        }

        const hostPct = Number(host?.commissionPercentage || 0);
        const hostUplinePot = (totalAmount * hostPct) / 100;
        if (!Number.isFinite(hostUplinePot) || hostUplinePot <= 0) return;

        const locationPartnerId = location?.locationHeadId || null;
        const countryHeadId = country?.countryHeadId || null;

        // Load involved users (if present)
        const [locationPartner, countryHead] = await Promise.all([
            locationPartnerId
                ? prisma.user.findUnique({
                      where: { id: locationPartnerId },
                      select: { id: true, commissionPercentage: true, role: { select: { name: true } } },
                  })
                : Promise.resolve(null),
            countryHeadId
                ? prisma.user.findUnique({
                      where: { id: countryHeadId },
                      select: { id: true, commissionPercentage: true, role: { select: { name: true } } },
                  })
                : Promise.resolve(null),
        ]);

        // Helper to clamp percent to [0,100]
        const pct = (v: unknown) => {
            const n = Number(v);
            if (!Number.isFinite(n)) return 0;
            return Math.max(0, Math.min(100, n));
        };

        // Step A: decide who receives the host's upline pot
        const entries: CommissionEntry[] = [];
        const addNet = (userId: string, netAmount: number, roleLevel: string) => {
            if (!userId) return;
            if (!Number.isFinite(netAmount) || netAmount <= 0) return;
            entries.push({
                userId,
                sourceUserId: hostId, // keep host as the consistent source driver
                netAmount,
                roleLevel: roleLevel || "UNKNOWN",
            });
        };

        // Allocate host pot to first available tier (LP -> CH -> Admin)
        if (locationPartner?.id) {
            // LP gross is hostUplinePot, but LP may owe % upward to CH/Admin
            const lpGross = hostUplinePot;
            const lpUpPct = pct(locationPartner.commissionPercentage);
            const lpUpAmount = (lpGross * lpUpPct) / 100;

            if (countryHead?.id) {
                // LP pays CH (lpUpAmount), LP keeps the remainder
                const chGross = lpUpAmount;
                const lpNet = lpGross - chGross;
                addNet(locationPartner.id, lpNet, locationPartner.role?.name || "UNKNOWN");

                // CH may owe % upward to Admin
                const chUpPct = pct(countryHead.commissionPercentage);
                const adminFromCh = (chGross * chUpPct) / 100;
                const chNet = chGross - adminFromCh;
                addNet(countryHead.id, chNet, countryHead.role?.name || "UNKNOWN");

                // Admin gets the top slice
                addNet(adminId, adminFromCh, "ADMIN");
            } else {
                // No CH: LP pays upward to Admin directly at LP percentage
                const adminFromLp = lpUpAmount;
                const lpNet = lpGross - adminFromLp;
                addNet(locationPartner.id, lpNet, locationPartner.role?.name || "UNKNOWN");
                addNet(adminId, adminFromLp, "ADMIN");
            }
        } else if (countryHead?.id) {
            // CH gross is hostUplinePot, then CH owes % upward to Admin
            const chGross = hostUplinePot;
            const chUpPct = pct(countryHead.commissionPercentage);
            const adminFromCh = (chGross * chUpPct) / 100;
            const chNet = chGross - adminFromCh;
            addNet(countryHead.id, chNet, countryHead.role?.name || "UNKNOWN");
            addNet(adminId, adminFromCh, "ADMIN");
        } else {
            // Neither LP nor CH: entire host upline pot goes to admin
            addNet(adminId, hostUplinePot, "ADMIN");
        }

        // Write final net commissions to DB
        for (const entry of entries) {
            if (entry.netAmount > 0) {
                await prisma.commission.create({
                    data: {
                        userId: entry.userId,
                        bookingId: bookingId,
                        amount: totalAmount, // The base booking amount for reference
                        commissionAmount: entry.netAmount,
                        roleLevel: entry.roleLevel,
                        status: "PENDING",
                        sourceUserId: entry.sourceUserId,
                    },
                });
            }
        }
    } catch (error) {
        console.error("Error calculating and distributing commissions:", error);
        // Don't throw, we don't want to fail the entire booking process if commission calculation has an error
    }
}
