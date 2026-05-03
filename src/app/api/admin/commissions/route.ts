import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getApiUser } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    // Use unified auth helper
    const authUser = await getApiUser(request);
    const requesterRole = authUser?.role;
    // const requesterId = authUser?.userId;
    // const requesterCountryId = authUser?.locationCountryId;
    // const requesterLocationIds = authUser?.locationIds || [];

    if (requesterRole !== 'ADMIN' && requesterRole !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admins only' }, { status: 403 });
    }

    // For ADMIN and SUPER_ADMIN, whereClause remains empty (no filter)
    let whereClause: any = {};

    const commissions = await prisma.commission.findMany({
      where: whereClause,
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true }
        },
        booking: {
          select: {
            id: true,
            date: true,
            totalPrice: true,
            experience: { select: { id: true, title: true } },
            event: { select: { id: true, title: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const formatted = commissions.map((c) => ({
      id: c.id,
      host: {
        id: c.user.id,
        name: `${c.user.firstName} ${c.user.lastName}`,
        email: c.user.email
      },
      experience: {
        id: c.booking.experience?.id ?? c.booking.event?.id ?? '',
        title: c.booking.experience?.title ?? c.booking.event?.title ?? ''
      },
      booking: {
        id: c.booking.id,
        date: c.booking.date.toISOString().split('T')[0],
        // Commission.amount is the canonical base amount for this commission row.
        amount: c.amount ?? c.booking.totalPrice ?? 0
      },
      commissionAmount: c.commissionAmount,
      status: c.status.toLowerCase(),
      payoutDate: c.payoutDate ? c.payoutDate.toISOString().split('T')[0] : null,
      roleLevel: c.roleLevel
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    console.error('Error fetching commissions:', error);
    return NextResponse.json({ error: 'Failed to fetch commissions' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { commissionId, status } = body;

    if (!commissionId || !status) {
      return NextResponse.json(
        { error: 'Commission ID and status are required' },
        { status: 400 }
      );
    }

    if (!['pending', 'paid', 'due'].includes(status.toLowerCase())) {
      return NextResponse.json(
        { error: 'Invalid status. Must be "pending", "paid", or "due"' },
        { status: 400 }
      );
    }

    // Check permissions - only ADMIN and SUPER_ADMIN can update commission status
    const authUser = await getApiUser(request);
    const requesterRole = authUser?.role;

    // Only ADMIN and SUPER_ADMIN can update commission status
    if (requesterRole !== 'ADMIN' && requesterRole !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'You do not have permission to update commission status' },
        { status: 403 }
      );
    }

    // Update the commission
    const updateData: any = {
      status: status.toLowerCase(),
      updatedAt: new Date(),
    };

    // If marking as paid, set the payout date to today
    if (status.toLowerCase() === 'paid') {
      updateData.payoutDate = new Date();
    } else if (status.toLowerCase() === 'pending' || status.toLowerCase() === 'due') {
      // If changing back to pending or due, clear the payout date
      updateData.payoutDate = null;
    }

    const updatedCommission = await prisma.commission.update({
      where: { id: commissionId },
      data: updateData,
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true }
        },
        booking: {
          select: {
            id: true,
            date: true,
            totalPrice: true,
            experience: { select: { id: true, title: true } },
            event: { select: { id: true, title: true } }
          }
        }
      }
    });

    // Format the response
    const formatted = {
      id: updatedCommission.id,
      host: {
        id: updatedCommission.user.id,
        name: `${updatedCommission.user.firstName} ${updatedCommission.user.lastName}`,
        email: updatedCommission.user.email
      },
      experience: {
        id: updatedCommission.booking.experience?.id ?? updatedCommission.booking.event?.id ?? '',
        title: updatedCommission.booking.experience?.title ?? updatedCommission.booking.event?.title ?? ''
      },
      booking: {
        id: updatedCommission.booking.id,
        date: updatedCommission.booking.date.toISOString().split('T')[0],
        // Keep PATCH response shape consistent with GET behavior.
        amount: updatedCommission.amount ?? updatedCommission.booking.totalPrice ?? 0
      },
      commissionAmount: updatedCommission.commissionAmount,
      status: updatedCommission.status.toLowerCase(),
      payoutDate: updatedCommission.payoutDate
        ? updatedCommission.payoutDate.toISOString().split('T')[0]
        : null,
      roleLevel: updatedCommission.roleLevel
    };

    return NextResponse.json(formatted);
  } catch (error) {
    console.error('Error updating commission:', error);
    return NextResponse.json(
      { error: 'Failed to update commission' },
      { status: 500 }
    );
  }
}
