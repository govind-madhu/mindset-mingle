import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    // Decode requester from auth-token cookie for role-based filtering
    let requesterId: string | undefined = undefined;
    let requesterRole: string | undefined = undefined;
    let requesterCountryId: string | undefined = undefined;
    let requesterLocationIds: string[] = [];

    try {
      const cookieHeader = request.headers.get('cookie') || '';
      const token = cookieHeader
        .split(';')
        .map((c) => c.trim())
        .find((c) => c.startsWith('auth-token='))
        ?.split('=')[1];
      if (token) {
        const decoded: any = jwt.verify(token, process.env.JWT_SECRET!);
        requesterId = decoded?.userId;
      }
    } catch {}

    if (requesterId) {
      try {
        const requester = await prisma.user.findUnique({
          where: { id: requesterId },
          include: { role: { select: { name: true } } },
        });
        requesterRole = requester?.role?.name;
        requesterCountryId = requester?.locationCountryId || undefined;
        requesterLocationIds = requester?.locationIds || [];
      } catch {}
    }

    // Build where clause based on role
    // ADMIN: View all commissions (no filter)
    // COUNTRY_HEAD: View commissions for hosts in their country
    // SUBLOCATION_PARTNER: View commissions for hosts in their locations
    // HOST: View only their own commissions
    let whereClause: any = {};

    if (requesterRole === 'HOST') {
      // Hosts can only see their own commissions
      whereClause = { userId: requesterId };
    } else if (requesterRole === 'SUBLOCATION_PARTNER' && requesterLocationIds.length > 0) {
      // Sub Location Partners see commissions from bookings in their locations
      whereClause = {
        booking: {
          OR: [
            { experience: { locationId: { in: requesterLocationIds } } },
            { event: { locationId: { in: requesterLocationIds } } }
          ]
        }
      };
    } else if (requesterRole === 'COUNTRY_HEAD' && requesterCountryId) {
      // Country Heads see commissions from bookings in their country
      whereClause = {
        booking: {
          OR: [
            { experience: { location: { countryId: requesterCountryId } } },
            { event: { location: { countryId: requesterCountryId } } }
          ]
        }
      };
    }
    // For ADMIN, whereClause remains empty (no filter)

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
        amount: c.booking.totalPrice ?? 0
      },
      commissionAmount: c.commissionAmount,
      status: c.status.toLowerCase(),
      payoutDate: c.payoutDate ? c.payoutDate.toISOString().split('T')[0] : null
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

    // Check permissions - only ADMIN and COUNTRY_HEAD can update commission status
    let requesterId: string | undefined = undefined;
    let requesterRole: string | undefined = undefined;

    try {
      const cookieHeader = request.headers.get('cookie') || '';
      const token = cookieHeader
        .split(';')
        .map((c) => c.trim())
        .find((c) => c.startsWith('auth-token='))
        ?.split('=')[1];
      if (token) {
        const decoded: any = jwt.verify(token, process.env.JWT_SECRET!);
        requesterId = decoded?.userId;
      }
    } catch {}

    if (requesterId) {
      try {
        const requester = await prisma.user.findUnique({
          where: { id: requesterId },
          include: { role: { select: { name: true } } },
        });
        requesterRole = requester?.role?.name;
      } catch {}
    }

    // Only ADMIN and COUNTRY_HEAD can update commission status
    if (requesterRole !== 'ADMIN' && requesterRole !== 'COUNTRY_HEAD') {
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
        amount: updatedCommission.booking.totalPrice ?? 0
      },
      commissionAmount: updatedCommission.commissionAmount,
      status: updatedCommission.status.toLowerCase(),
      payoutDate: updatedCommission.payoutDate 
        ? updatedCommission.payoutDate.toISOString().split('T')[0] 
        : null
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
