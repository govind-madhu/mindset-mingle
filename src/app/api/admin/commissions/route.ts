import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET() {
  try {
    const commissions = await prisma.commission.findMany({
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true }
        },
        booking: {
          select: {
            id: true,
            date: true,
            totalPrice: true,
            experience: { select: { id: true, title: true } }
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
        id: c.booking.experience?.id ?? '',
        title: c.booking.experience?.title ?? ''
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
