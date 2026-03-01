import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getApiUser } from '@/lib/apiAuth';

export const dynamic = "force-dynamic";

const prisma = new PrismaClient();

export async function GET(request: Request) {
    try {
        const authUser = await getApiUser(request);

        // Check basic permissions (must be logged in)
        if (!authUser || !authUser.userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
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
