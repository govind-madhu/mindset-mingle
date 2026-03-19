import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getApiUser } from '@/lib/apiAuth';

export const dynamic = "force-dynamic";

export async function PUT(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        // Auth check
        const authUser = await getApiUser(request);
        if (!authUser || (authUser.role !== 'ADMIN' && authUser.role !== 'SUPER_ADMIN')) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        const partnerId = params.id;
        const body = await request.json();
        const { status } = body;

        if (!['APPROVED', 'REJECTED'].includes(status)) {
            return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
        }

        // Start transaction
        const result = await prisma.$transaction(async (tx) => {
            // Update partner status
            const partner = await tx.partner.update({
                where: { id: partnerId },
                data: { approvalStatus: status },
                include: { user: true }
            });

            // If approved, update user role to HOST
            if (status === 'APPROVED') {
                const hostRole = await tx.role.findUnique({
                    where: { name: 'HOST' }
                });

                if (hostRole) {
                    await tx.user.update({
                        where: { id: partner.userId },
                        data: { role: { connect: { id: hostRole.id } } }
                    });
                } else {
                    console.warn('HOST role not found in database. User role not updated.');
                }
            }

            return partner;
        });

        return NextResponse.json(result);

    } catch (error) {
        console.error('Error updating host approval:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
