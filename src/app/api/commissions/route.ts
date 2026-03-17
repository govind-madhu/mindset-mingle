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
            include: {
                booking: {
                    select: {
                        id: true,
                        totalPrice: true,
                        createdAt: true,
                    }
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        });

        // We also need the source user name if sourceUserId is present
        const commissionsWithSource = await Promise.all(
            commissions.map(async (comm) => {
                let sourceUserName = "Unknown";
                const sourceId = (comm as any).sourceUserId;
                if (sourceId) {
                    const sourceUser = await prisma.user.findUnique({
                        where: { id: sourceId },
                        select: { firstName: true, lastName: true },
                    });
                    if (sourceUser) {
                        sourceUserName = `${sourceUser.firstName || ""} ${sourceUser.lastName || ""}`.trim();
                    }
                }
                return {
                    ...comm,
                    sourceUserName: sourceUserName || "Unknown",
                };
            })
        );

        return NextResponse.json({ commissions: commissionsWithSource }, { status: 200 });
    } catch (error: any) {
        console.error("Error fetching commissions:", error);
        return NextResponse.json(
            { error: "Failed to fetch commissions" },
            { status: 500 }
        );
    }
}
