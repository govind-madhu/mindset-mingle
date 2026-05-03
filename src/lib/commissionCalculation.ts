import { prisma } from "./prisma";

interface CommissionEntry {
    userId: string;
    netAmount: number;
    roleLevel: string;
}

/**
 * Calculates and creates commission records for a booking using a geo hierarchy:
 * Host (net retention) -> (Location Partner if present else Country Head else Admin) for the upline pot.
 *
 * Cascading rule (child-driven):
 * - Host.commissionPercentage is the host's retained share of the gross booking revenue.
 * - The upline pot is (booking total - host share); that remainder is split among LP -> CH -> Admin.
 * - If Location Partner receives that amount, LocationPartner.commissionPercentage decides what portion
 *   of their earned amount moves up to Country Head (or Admin if Country Head is missing).
 * - If Country Head receives any amount, CountryHead.commissionPercentage decides what portion
 *   moves up to Admin.
 * - The host receives a HOST row for their share (Total x Host% / 100).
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

        // Avoid duplicate rows if payment verification runs more than once.
        const existingForBooking = await prisma.commission.count({ where: { bookingId } });
        if (existingForBooking > 0) {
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

        const pct = (v: unknown) => {
            const n = Number(v);
            if (!Number.isFinite(n)) return 0;
            return Math.max(0, Math.min(100, n));
        };

        const entries: CommissionEntry[] = [];
        const addNet = (userId: string, netAmount: number, roleLevel: string) => {
            if (!userId) return;
            if (!Number.isFinite(netAmount) || netAmount <= 0) return;
            entries.push({
                userId,
                netAmount,
                roleLevel: roleLevel || "UNKNOWN",
            });
        };

        addNet(hostId, hostNet, "HOST");

        if (hostUplinePot <= 0) {
            // Nothing more to distribute upward.
        } else if (!adminId) {
            console.error("Admin user not found for commission calculation (upline pot requires admin)");
        } else if (locationPartner?.id) {
            const lpGross = hostUplinePot;
            const lpUpPct = pct(locationPartner.commissionPercentage);
            const lpUpAmount = (lpGross * lpUpPct) / 100;

            if (countryHead?.id) {
                const chGross = lpUpAmount;
                const lpNet = lpGross - chGross;
                addNet(locationPartner.id, lpNet, locationPartner.role?.name || "UNKNOWN");

                const chUpPct = pct(countryHead.commissionPercentage);
                const adminFromCh = (chGross * chUpPct) / 100;
                const chNet = chGross - adminFromCh;
                addNet(countryHead.id, chNet, countryHead.role?.name || "UNKNOWN");

                addNet(adminId, adminFromCh, "ADMIN");
            } else {
                const adminFromLp = lpUpAmount;
                const lpNet = lpGross - adminFromLp;
                addNet(locationPartner.id, lpNet, locationPartner.role?.name || "UNKNOWN");
                addNet(adminId, adminFromLp, "ADMIN");
            }
        } else if (countryHead?.id) {
            const chGross = hostUplinePot;
            const chUpPct = pct(countryHead.commissionPercentage);
            const adminFromCh = (chGross * chUpPct) / 100;
            const chNet = chGross - adminFromCh;
            addNet(countryHead.id, chNet, countryHead.role?.name || "UNKNOWN");
            addNet(adminId, adminFromCh, "ADMIN");
        } else {
            addNet(adminId, hostUplinePot, "ADMIN");
        }

        for (const entry of entries) {
            if (entry.netAmount > 0) {
                await prisma.commission.create({
                    data: {
                        userId: entry.userId,
                        bookingId,
                        amount: totalAmount,
                        commissionAmount: entry.netAmount,
                        roleLevel: entry.roleLevel,
                        status: "PENDING",
                    },
                });
            }
        }
    } catch (error) {
        console.error("Error calculating and distributing commissions:", error);
        // Do not block booking confirmation if commission creation fails.
    }
}
