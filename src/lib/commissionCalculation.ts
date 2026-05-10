import { prisma } from "./prisma";

interface CommissionEntry {
    userId: string;
    sourceUserId: string;
    netAmount: number;
    roleLevel: string;
}

/**
 * Calculates and creates commission records for a booking using a geo hierarchy:
 * Host (net retention) -> (Location Partner if present else Country Head else Admin) for the upline pot.
 *
 * Cascading rule (child-driven):
 * - Host.commissionPercentage is the host’s share of gross booking revenue (e.g. 20% of ₹1000 = ₹200).
 * - The upline pot is (booking total − host share); that remainder is split among LP → CH → Admin.
 * - If Location Partner receives that amount, LocationPartner.commissionPercentage decides what portion
 *   of their earned amount moves up to Country Head (or Admin if Country Head missing).
 * - If Country Head receives any amount, CountryHead.commissionPercentage decides what portion
 *   moves up to Admin.
 * - The host receives a HOST row for their share (Total × Host% / 100).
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
            console.error("[Commission] Booking not found for commission calculation:", bookingId);
            return;
        }

        // Avoid duplicate rows if payment verification runs more than once (admin backfill only targets bookings with no commissions).
        const existingForBooking = await prisma.commission.count({ where: { bookingId } });
        if (existingForBooking > 0) {
            console.log('[Commission] Skipping - commissions already exist for booking:', bookingId);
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

        const hostPctRaw = Number(host?.commissionPercentage || 0);
        const hostPct = Number.isFinite(hostPctRaw)
            ? Math.max(0, Math.min(100, hostPctRaw))
            : 0;
        const hostNet = (totalAmount * hostPct) / 100;
        const hostUplinePot = Math.max(0, totalAmount - hostNet);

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

        // Host keeps everything except the upline pot (when % is 0, host keeps full booking total)
        addNet(hostId, hostNet, "HOST");

        // Allocate upline pot to first available tier (LP -> CH -> Admin)
        if (hostUplinePot <= 0) {
            // nothing more to split
        } else if (!adminId) {
            console.error("Admin user not found for commission calculation (upline pot requires admin)");
        } else if (locationPartner?.id) {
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
        console.log('[Commission] Creating commission records:', { 
            bookingId, 
            entriesCount: entries.length,
            totalAllocated: entries.reduce((sum, e) => sum + e.netAmount, 0)
        });
        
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
                console.log('[Commission] Created:', {
                    userId: entry.userId,
                    roleLevel: entry.roleLevel,
                    netAmount: entry.netAmount
                });
            }
        }
        
        console.log('[Commission] Calculation complete for booking:', bookingId);
    } catch (error) {
        console.error("[Commission] Error calculating and distributing commissions:", error);
        console.error("[Commission] Error details:", { bookingId, totalAmount, hostId });
        // Don't throw, we don't want to fail the entire booking process if commission calculation has an error
    }
}
