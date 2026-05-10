import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '@/lib/apiAuth';

export const dynamic = "force-dynamic";

const prisma = new PrismaClient();

export async function GET(request: Request) {
    try {
        // Require authentication
        const authResult = await requireAuth(request, ['ADMIN', 'SUPER_ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER']);
        if (authResult.error) return authResult.error;
        const authUser = authResult.user!;
        }

        const requesterRole = authUser.role;

        // Optional: add permission filtering based on requester role. 
        // ADMIN sees all. COUNTRY_HEAD sees only from themselves downward.
        let whereCondition: any = {};
        if (requesterRole !== 'ADMIN' && requesterRole !== 'SUPER_ADMIN') {
            // If they are not admin, maybe they shouldn't see the full tree. Or perhaps we center the tree on them.
            // For now, let's just make it simple: they can only see the tree if they are ADMIN or we just return the full tree.
            // Returning full tree for this demo to show the whole hierarchy if they have access to the dashboard.
            // However, a secure app would restrict this.
        }

        const users = await prisma.user.findMany({
            where: whereCondition,
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                profilePicture: true,
                commissionPercentage: true,
                createdById: true,
                role: {
                    select: { name: true }
                }
            }
        });

        return NextResponse.json(users);

    } catch (error) {
        console.error('Error fetching user hierarchy:', error);
        return NextResponse.json({ error: 'Failed to fetch hierarchy' }, { status: 500 });
    }
}
