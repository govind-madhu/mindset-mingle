import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/apiAuth';

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
    try {
        // Require admin authentication
        const authResult = await requireAuth(request, ['ADMIN', 'SUPER_ADMIN']);
        if (authResult.error) return authResult.error;

        const { searchParams } = new URL(request.url);
        const status = searchParams.get('status') || 'PENDING';

        const pendingPartners = await prisma.partner.findMany({
            where: {
                approvalStatus: status as any,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        phone: true,
                        profilePicture: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return NextResponse.json(pendingPartners);
    } catch (error) {
        console.error('Error fetching pending host approvals:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
