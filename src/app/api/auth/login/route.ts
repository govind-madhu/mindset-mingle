import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  next: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    // allow optional 'next' param so the client can be redirected after login
    const { email, password, next } = loginSchema.parse(body);
    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
      include: {
        role: {
          select: {
            name: true,
          },
        },
        partner: {
          select: {
            approvalStatus: true,
          }
        }
      }
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { message: 'Invalid email or password' },
        { status: 401 }
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      return NextResponse.json(
        { message: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Check if email is verified
    if (!user.emailVerified) {
      return NextResponse.json(
        {
          message: 'Please verify your email before logging in. Check your inbox for the verification link.',
          code: 'EMAIL_NOT_VERIFIED',
        },
        { status: 403 }
      );
    }

    // Create user data (augment with assignment info for certain roles)
    const fullName = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || (user.firstName ?? '');
    const baseUserData: any = {
      id: user.id,
      email: user.email,
      name: fullName,
      role: user.role?.name || 'USER',
      approvalStatus: user.partner?.approvalStatus,
    };
    // If the user is a COUNTRY_HEAD, include locationCountryId in cookie
    if (baseUserData.role === 'COUNTRY_HEAD') {
      if (typeof (user as any).locationCountryId !== 'undefined') {
        baseUserData.locationCountryId = (user as any).locationCountryId;
      }
    }
    // If the user is a SUBLOCATION_PARTNER, include both locationCountryId and locationIds in cookie
    if (baseUserData.role === 'SUBLOCATION_PARTNER') {
      if (typeof (user as any).locationCountryId !== 'undefined') {
        baseUserData.locationCountryId = (user as any).locationCountryId;
      }
      if (Array.isArray((user as any).locationIds)) {
        baseUserData.locationIds = (user as any).locationIds;
      }
    }
    const userData = baseUserData;

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user.id,
        email: normalizedEmail,
        role: user.role?.name
      },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    const response = NextResponse.json({
      message: 'Login successful',
      user: userData,
      token,
      next: typeof next === 'string' ? next : undefined,
    });

    // Set two cookies:
    // Determine if we should use Secure flag
    const isProduction = process.env.NODE_ENV === 'production';
    const secureFlag = isProduction ? 'Secure;' : '';

    // 1. HttpOnly secure cookie for server-side auth
    response.headers.append(
      'Set-Cookie',
      `auth-token=${token}; Path=/; Max-Age=604800; HttpOnly; ${secureFlag} SameSite=Strict`
    );

    // 2. Accessible cookie for client-side UI (user info only, no sensitive data)
    response.headers.append(
      'Set-Cookie',
      `user=${encodeURIComponent(JSON.stringify(userData))}; Path=/; Max-Age=604800; ${secureFlag} SameSite=Strict`
    );

    return response;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { message: 'Invalid input', errors: error.errors },
        { status: 400 }
      );
    }

    console.error('Login error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}