import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getApiUser } from '@/lib/apiAuth';
import { sendHostApprovalEmail, sendHostRejectionEmail } from '@/lib/mailer';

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

        let hostRole = await prisma.role.findUnique({
            where: { name: 'HOST' }
        });
        let customerRole = await prisma.role.findUnique({
            where: { name: 'CUSTOMER' }
        });

        if (!hostRole) {
            hostRole = await prisma.role.create({
                data: { name: 'HOST' }
            });
        }

        if (!customerRole) {
            customerRole = await prisma.role.create({
                data: { name: 'CUSTOMER' }
            });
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
                if (hostRole) {
                    await tx.user.update({
                        where: { id: partner.userId },
                        data: { role: { connect: { id: hostRole.id } } }
                    });
                } else {
                    console.warn('HOST role not found in database. User role not updated.');
                }
            } else if (customerRole) {
                await tx.user.update({
                    where: { id: partner.userId },
                    data: { role: { connect: { id: customerRole.id } } }
                });
            }

            return partner;
        });

        try {
            if (status === 'APPROVED') {
                await sendHostApprovalEmail({
                    to: result.user.email,
                    firstName: result.user.firstName,
                    businessName: result.businessName,
                });
            } else {
                await sendHostRejectionEmail({
                    to: result.user.email,
                    firstName: result.user.firstName,
                    businessName: result.businessName,
                });
            }
        } catch (emailError) {
            console.error(`Failed to send host ${status.toLowerCase()} email:`, emailError);
        }

        return NextResponse.json(result);

    } catch (error) {
        console.error('Error updating host approval:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
