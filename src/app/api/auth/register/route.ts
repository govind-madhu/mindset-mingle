import { NextResponse } from 'next/server';
import { PrismaClient, UserRole } from '@prisma/client';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

// Accept either firstName/lastName (preferred) or legacy name
const registerSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  name: z.string().min(2).optional(),
  email: z.string().email(),
  password: z.string().min(8),
  role: z
    .enum(['CUSTOMER', 'HOST', 'ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER'])
    .optional()
    .default('CUSTOMER'),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.parse(body);
    const { email, password, role = 'CUSTOMER' } = parsed;
    const normalizedEmail = email.trim().toLowerCase();

    // Derive first and last name
    let firstName = parsed.firstName?.trim() || '';
    let lastName = parsed.lastName?.trim() || '';
    if ((!firstName || !lastName) && parsed.name) {
      const parts = parsed.name.trim().split(/\s+/);
      firstName = firstName || parts[0] || '';
      lastName = lastName || (parts.slice(1).join(' ') || '');
    }

    if (!firstName || !lastName) {
      return NextResponse.json(
        { message: 'First name and last name are required' },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        { message: 'Email already registered' },
        { status: 400 }
      );
    }

    // Hash the password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user with hashed password
    const user = await prisma.user.create({
      data: {
        firstName,
        lastName,
        email: normalizedEmail,
        passwordHash: hashedPassword,
        role: {
          connect: {
            name: role, 
          },
        },
        status: 'ACTIVE',
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: {
          select: {
            name: true,
          },
        },
      },
    });

    return NextResponse.json({
      message: 'User registered successfully',
      user: {
        id: user.id,
        email: user.email,
        name: `${user.firstName} ${user.lastName}`.trim(),
        role: user.role,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { message: 'Invalid input', errors: error.errors },
        { status: 400 }
      );
    }

    console.error('Registration error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}