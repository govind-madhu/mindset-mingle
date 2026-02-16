import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';
import { sendMail } from '@/lib/mailer';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Do not reveal whether email exists
      return NextResponse.json({ message: 'If an account exists, a reset email has been sent.' });
    }

    // Invalidate old tokens (optional)
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 1); // 1 hour
    await prisma.passwordResetToken.create({ data: { userId: user.id, token, expiresAt } });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const resetLink = `${appUrl}/reset-password?token=${token}`;

    await sendMail({
      to: user.email,
      subject: 'Reset your password',
      html: `<p>Hello ${user.firstName},</p>
             <p>You requested to reset your password. Click the link below to continue:</p>
             <p><a href="${resetLink}">Reset Password</a></p>
             <p>This link expires in 1 hour.</p>`,
      text: `Reset your password: ${resetLink}`,
    });

    return NextResponse.json({ message: 'If an account exists, a reset email has been sent.' });
  } catch (error) {
    console.error('[POST /api/auth/password-reset] Error:', error);
    return NextResponse.json({ error: 'Failed to send reset email' }, { status: 500 });
  }
}
