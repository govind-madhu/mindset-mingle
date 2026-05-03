import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getApiUser } from "@/lib/apiAuth";

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    try {
        const authUser = await getApiUser(req);

        if (!authUser || !authUser.userId) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        // Fetch commissions for the logged-in user
        const commissions = await prisma.commission.findMany({
            where: {
                userId: authUser.userId,
            },
            select: {
                id: true,
                amount: true,
                commissionAmount: true,
                roleLevel: true,
                createdAt: true,
                status: true,
                booking: {
                    select: {
                        id: true,
                        totalPrice: true,
                        createdAt: true,
                        user: {
                            select: {
                                firstName: true,
                                lastName: true,
                            },
                        },
                    }
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        });

        const commissionsWithSource = commissions.map((comm) => {
            const bookingUser = comm.booking?.user;
            const sourceUserName =
                `${bookingUser?.firstName || ""} ${bookingUser?.lastName || ""}`.trim() || "Booking customer";
            const bookingValue = Number(comm.booking?.totalPrice || comm.amount || 0);
            const sharePercentage =
                bookingValue > 0 ? Number(((comm.commissionAmount / bookingValue) * 100).toFixed(2)) : 0;

            return {
                ...comm,
                sourceUserName,
                bookingValue,
                sharePercentage,
            };
        });

        return NextResponse.json({ commissions: commissionsWithSource }, { status: 200 });
    } catch (error: any) {
        console.error("Error fetching commissions:", error);
        return NextResponse.json(
            { error: "Failed to fetch commissions" },
            { status: 500 }
        );
    }
}
