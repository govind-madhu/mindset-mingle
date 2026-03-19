import { prisma } from "./prisma";

interface CommissionEntry {
    userId: string;
    sourceUserId: string;
    grossAmount: number;
    netAmount: number;
    roleLevel: string;
}

/**
 * Calculates and creates commission records for a booking recursively up the hierarchy (Location Head -> Country Head -> Admin).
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

        let poolAmount = totalAmount; // Level 1 is calculated from total booking

        const orderedBeneficiaryIds: string[] = [];

        if (location?.locationHeadId) {
            orderedBeneficiaryIds.push(location.locationHeadId);
        }
        if (country?.countryHeadId && !orderedBeneficiaryIds.includes(country.countryHeadId)) {
            orderedBeneficiaryIds.push(country.countryHeadId);
        }

        // Find an admin user
        const adminUser = await prisma.user.findFirst({
            where: { role: { name: "ADMIN" } },
            select: { id: true },
        });

        if (adminUser && !orderedBeneficiaryIds.includes(adminUser.id)) {
            orderedBeneficiaryIds.push(adminUser.id);
        }

        const entries: CommissionEntry[] = [];
        let currentSourceUserId = hostId;

        for (const userId of orderedBeneficiaryIds) {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { commissionPercentage: true, role: { select: { name: true } } },
            });

            if (user && user.commissionPercentage && user.commissionPercentage > 0) {
                const grossCommission = (poolAmount * user.commissionPercentage) / 100;

                entries.push({
                    userId: userId,
                    sourceUserId: currentSourceUserId,
                    grossAmount: grossCommission,
                    netAmount: grossCommission, // Initialized to gross, will be adjusted
                    roleLevel: user.role?.name || "UNKNOWN",
                });

                // The pool for the next level up is the gross commission we just calculated
                poolAmount = grossCommission;
                currentSourceUserId = userId; // The next tier's source is the current tier
            } else {
                // If a user in the chain has 0% commission or no commission setup, 
                // skip them so the calculation continues with the current pool for the next tier
                continue;
            }
        }

        // Adjust net amounts: each level pays the level above it from its gross commission
        for (let i = 0; i < entries.length - 1; i++) {
            entries[i].netAmount = entries[i].grossAmount - entries[i + 1].grossAmount;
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
