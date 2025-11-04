import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const { token } = await request.json();

    console.log('[verify-reset-token] Received token:', token);

    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    // Find the token in database
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    });

    console.log('[verify-reset-token] Token found in DB:', resetToken ? 'Yes' : 'No');
    
    if (!resetToken) {
      // Check if any tokens exist for debugging
      const allTokens = await prisma.passwordResetToken.findMany({
        select: { token: true, expiresAt: true, createdAt: true },
      });
      console.log('[verify-reset-token] All tokens in DB:', allTokens.length);
      return NextResponse.json({ error: 'Invalid token' }, { status: 400 });
    }

    // Check if token has expired
    console.log('[verify-reset-token] Token expiry:', resetToken.expiresAt, 'Current time:', new Date());
    if (new Date() > resetToken.expiresAt) {
      // Delete expired token
      await prisma.passwordResetToken.delete({ where: { token } });
      return NextResponse.json({ error: 'Token has expired' }, { status: 400 });
    }

    return NextResponse.json({ valid: true, message: 'Token is valid' });
  } catch (error) {
    console.error('Error verifying reset token:', error);
    return NextResponse.json({ error: 'Failed to verify token' }, { status: 500 });
  }
}
