import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getApiUser } from '@/lib/apiAuth';
import { PartnerStatus } from '@prisma/client';
import { sendHostApprovalNotification, sendHostRejectionNotification } from '@/lib/bookingNotifications';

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
        const body = await request.json() as { status: string; commissionPercentage?: number };
        const { status: rawStatus, commissionPercentage } = body;

        if (!['APPROVED', 'REJECTED'].includes(rawStatus)) {
            return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
        }

        if (
            commissionPercentage !== undefined &&
            (typeof commissionPercentage !== 'number' || commissionPercentage < 0 || commissionPercentage > 100)
        ) {
            return NextResponse.json({ error: 'commissionPercentage must be a number between 0 and 100' }, { status: 400 });
        }

        const status = rawStatus as PartnerStatus;

        // Start transaction
        const result = await prisma.$transaction(async (tx) => {
            // Update partner status
            const partner = await tx.partner.update({
                where: { id: partnerId },
                data: { approvalStatus: status },
                include: { user: true }
            });

            // If approved, update user role to HOST and optionally set commission
            if (status === PartnerStatus.APPROVED) {
                const hostRole = await tx.role.findUnique({
                    where: { name: 'HOST' }
                });

                const userUpdateData: { role?: { connect: { id: string } }; commissionPercentage?: number } = {};

                if (hostRole) {
                    userUpdateData.role = { connect: { id: hostRole.id } };
                } else {
                    console.warn('HOST role not found in database. User role not updated.');
                }

                if (commissionPercentage !== undefined) {
                    userUpdateData.commissionPercentage = commissionPercentage;
                }

                if (Object.keys(userUpdateData).length > 0) {
                    await tx.user.update({
                        where: { id: partner.userId },
                        data: userUpdateData,
                    });
                }
            }

            return partner;
        });

        // Send email notification to host
        try {
            const hostName = `${result.user.firstName || ''} ${result.user.lastName || ''}`.trim() || 'Host';
            
            if (status === PartnerStatus.APPROVED) {
                await sendHostApprovalNotification({
                    hostEmail: result.user.email,
                    hostName,
                    commissionPercentage,
                });
            } else if (status === PartnerStatus.REJECTED) {
                await sendHostRejectionNotification({
                    hostEmail: result.user.email,
                    hostName,
                });
            }
        } catch (emailError) {
            console.error('[host-approvals] Failed to send notification email:', emailError);
            // Don't fail the approval/rejection if email fails
        }

        return NextResponse.json(result);

    } catch (error) {
        console.error('Error updating host approval:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
