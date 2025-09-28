import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = loginSchema.parse(body);
    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
      include: {
        role: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!user) {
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

    // Create user data
    const fullName = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || (user.firstName ?? '');
    const userData = {
      id: user.id,
      email: user.email,
      name: fullName,
      role: user.role?.name || 'USER',
    };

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
    });

    // Set two cookies:
    // 1. HttpOnly secure cookie for server-side auth
    response.headers.append(
      'Set-Cookie',
      `auth-token=${token}; Path=/; Max-Age=604800; HttpOnly; Secure; SameSite=Strict`
    );

    // 2. Accessible cookie for client-side UI (user info only, no sensitive data)
    response.headers.append(
      'Set-Cookie',
      `user=${encodeURIComponent(JSON.stringify(userData))}; Path=/; Max-Age=604800; Secure; SameSite=Strict`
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