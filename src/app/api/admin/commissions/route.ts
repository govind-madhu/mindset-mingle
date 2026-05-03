import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getApiUser } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

type AdminCommissionRow = {
  id: string;
  host: {
    id: string;
    name: string;
    email: string;
  };
  experience: {
    id: string;
    title: string;
  };
  booking: {
    id: string;
    date: string;
    amount: number;
  };
  commissionAmount: number;
  sharePercentage: number;
  status: 'pending' | 'paid' | 'due';
  payoutDate: string | null;
  roleLevel?: string | null;
};

function formatName(firstName?: string | null, lastName?: string | null) {
  return [firstName, lastName].filter(Boolean).join(' ').trim() || 'Unknown';
}

function normalizeStatus(status: string | null | undefined): 'pending' | 'paid' | 'due' {
  const normalized = (status || 'pending').toLowerCase();
  if (normalized === 'paid') return 'paid';
  if (normalized === 'due') return 'due';
  return 'pending';
}

async function resolveAdminRequester(request: Request) {
  const authUser = await getApiUser(request);
  if (authUser?.role && ['ADMIN', 'SUPER_ADMIN'].includes(authUser.role)) {
    return authUser;
  }

  const headerUserId = request.headers.get('x-user-id');
  const headerRole = request.headers.get('x-user-role');

  if (!headerUserId || !headerRole || !['ADMIN', 'SUPER_ADMIN'].includes(headerRole)) {
    return null;
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: headerUserId },
    select: {
      id: true,
      role: { select: { name: true } },
      locationCountryId: true,
      locationIds: true,
    },
  });

  if (!dbUser || !dbUser.role?.name || !['ADMIN', 'SUPER_ADMIN'].includes(dbUser.role.name)) {
    return null;
  }

  return {
    userId: dbUser.id,
    role: dbUser.role.name,
    locationCountryId: dbUser.locationCountryId || undefined,
    locationIds: dbUser.locationIds || undefined,
  };
}

export async function GET(request: Request) {
  try {
    const authUser = await resolveAdminRequester(request);
    const requesterRole = authUser?.role;

    if (requesterRole !== 'ADMIN' && requesterRole !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admins only' }, { status: 403 });
    }

    const commissions = await prisma.commission.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        userId: true,
        bookingId: true,
        amount: true,
        commissionAmount: true,
        status: true,
        payoutDate: true,
        roleLevel: true,
        booking: {
          select: {
            id: true,
            date: true,
            totalPrice: true,
            experience: { select: { id: true, title: true } },
            event: { select: { id: true, title: true } },
          },
        },
      },
    });

    const formatted: AdminCommissionRow[] = await Promise.all(
      commissions.map(async (c) => {
        const user = await prisma.user.findUnique({
          where: { id: c.userId },
          select: { id: true, firstName: true, lastName: true, email: true },
        });

        const booking = c.booking;
        const experienceTitle = booking?.experience?.title ?? booking?.event?.title ?? 'Unknown';
        const experienceId = String(booking?.experience?.id ?? booking?.event?.id ?? '');
        const bookingAmount = Number(booking?.totalPrice ?? c.amount ?? 0);
        const sharePercentage =
          bookingAmount > 0 ? Number(((c.commissionAmount / bookingAmount) * 100).toFixed(2)) : 0;

        return {
          id: c.id,
          host: {
            id: user?.id || c.userId,
            name: formatName(user?.firstName, user?.lastName),
            email: user?.email || 'Unknown',
          },
          experience: {
            id: experienceId,
            title: experienceTitle,
          },
          booking: {
            id: booking?.id || c.bookingId,
            date: booking?.date ? booking.date.toISOString().split('T')[0] : '',
            amount: bookingAmount,
          },
          commissionAmount: c.commissionAmount,
          sharePercentage,
          status: normalizeStatus(c.status),
          payoutDate: c.payoutDate ? c.payoutDate.toISOString().split('T')[0] : null,
          roleLevel: c.roleLevel,
        };
      })
    );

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

    const normalizedStatus = String(status).toLowerCase();
    if (!['pending', 'paid', 'due'].includes(normalizedStatus)) {
      return NextResponse.json(
        { error: 'Invalid status. Must be "pending", "paid", or "due"' },
        { status: 400 }
      );
    }

    const authUser = await resolveAdminRequester(request);
    const requesterRole = authUser?.role;

    if (requesterRole !== 'ADMIN' && requesterRole !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'You do not have permission to update commission status' },
        { status: 403 }
      );
    }

    const updateData: { status: string; updatedAt: Date; payoutDate?: Date | null } = {
      status: normalizedStatus,
      updatedAt: new Date(),
    };

    if (normalizedStatus === 'paid') {
      updateData.payoutDate = new Date();
    } else if (normalizedStatus === 'pending' || normalizedStatus === 'due') {
      updateData.payoutDate = null;
    }

    const updatedCommission = await prisma.commission.update({
      where: { id: commissionId },
      data: updateData,
      select: {
        id: true,
        userId: true,
        bookingId: true,
        amount: true,
        commissionAmount: true,
        status: true,
        payoutDate: true,
        roleLevel: true,
        booking: {
          select: {
            id: true,
            date: true,
            totalPrice: true,
            experience: { select: { id: true, title: true } },
            event: { select: { id: true, title: true } },
          },
        },
        user: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    return NextResponse.json({
      id: updatedCommission.id,
      host: {
        id: updatedCommission.user?.id || updatedCommission.userId,
        name: formatName(updatedCommission.user?.firstName, updatedCommission.user?.lastName),
        email: updatedCommission.user?.email || 'Unknown',
      },
      experience: {
        id: String(updatedCommission.booking?.experience?.id ?? updatedCommission.booking?.event?.id ?? ''),
        title: updatedCommission.booking?.experience?.title ?? updatedCommission.booking?.event?.title ?? 'Unknown',
      },
      booking: {
        id: updatedCommission.booking?.id || updatedCommission.bookingId,
        date: updatedCommission.booking?.date ? updatedCommission.booking.date.toISOString().split('T')[0] : '',
        amount: Number(updatedCommission.booking?.totalPrice ?? updatedCommission.amount ?? 0),
      },
      commissionAmount: updatedCommission.commissionAmount,
      sharePercentage:
        Number(updatedCommission.booking?.totalPrice ?? updatedCommission.amount ?? 0) > 0
          ? Number(
              (
                (updatedCommission.commissionAmount /
                  Number(updatedCommission.booking?.totalPrice ?? updatedCommission.amount ?? 0)) *
                100
              ).toFixed(2)
            )
          : 0,
      status: normalizeStatus(updatedCommission.status),
      payoutDate: updatedCommission.payoutDate
        ? updatedCommission.payoutDate.toISOString().split('T')[0]
        : null,
      roleLevel: updatedCommission.roleLevel,
    });
  } catch (error) {
    console.error('Error updating commission:', error);
    return NextResponse.json(
      { error: 'Failed to update commission' },
      { status: 500 }
    );
  }
}
