import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { sendMail } from '@/lib/mailer';

const prisma = new PrismaClient();

// GET /api/admin/users
export async function GET() {
  try {
    const users = await prisma.user.findMany({
      include: {
        role: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}

// POST /api/admin/users
const createUserSchema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['ADMIN','COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST']),
  phone: z.string().optional(),
  commissionPercentage: z
    .number({ invalid_type_error: 'commissionPercentage must be a number' })
    .min(0, 'Commission must be at least 0%')
    .max(100, 'Commission cannot exceed 100%')
    .optional(),
  // For Location Head assignment
  countryId: z.string().optional(),
  locationIds: z.array(z.string()).optional(),
}).superRefine((data, ctx) => {
  if (data.role === 'COUNTRY_HEAD') {
    if (!data.countryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['countryId'],
        message: 'countryId is required when role is COUNTRY_HEAD',
      });
    }
  }
  if (data.role === 'SUBLOCATION_PARTNER') {
    if (!data.countryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['countryId'],
        message: 'countryId is required when role is SUBLOCATION_PARTNER',
      });
    }
    if (!Array.isArray(data.locationIds) || data.locationIds.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['locationIds'],
        message: 'At least one locationId is required when role is SUBLOCATION_PARTNER',
      });
    }
  }
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log('[POST /api/admin/users] Incoming body:', {
      ...body,
      password: body?.password ? '***' : undefined,
    });
    const validatedData = createUserSchema.parse(body);
    console.log('[POST /api/admin/users] Parsed role and assignment:', {
      role: validatedData.role,
      countryId: validatedData.countryId,
      locationIds: validatedData.locationIds,
    });

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 400 }
      );
    }

    // Hash the password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(validatedData.password, saltRounds);

    // Create new user
    const user = await prisma.user.create({
      data: {
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        email: validatedData.email,
        passwordHash: hashedPassword,
        phone: validatedData.phone,
        commissionPercentage: validatedData.commissionPercentage ?? 0,
        role: {
          connect: { name: validatedData.role },
        },
        // Store assignment info directly based on role
        ...(validatedData.role === 'SUBLOCATION_PARTNER'
          ? {
              locationCountryId: validatedData.countryId ?? null,
              locationIds: Array.isArray(validatedData.locationIds) ? validatedData.locationIds : [],
            }
          : validatedData.role === 'COUNTRY_HEAD'
          ? {
              locationCountryId: validatedData.countryId ?? null,
            }
          : {}),
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        commissionPercentage: true,
        role: true,
        createdAt: true,
      },
    });

    // If creating a Location Head, assign country and locations
    if (validatedData.role === 'SUBLOCATION_PARTNER') {
      const { countryId, locationIds } = validatedData as any;
      // Optionally link country access
      if (countryId) {
        try {
          await prisma.user.update({
            where: { id: user.id },
            data: { countries: { set: [{ id: countryId }] } },
          });
        } catch (e) {
          // ignore linking errors, continue
        }
      }
      if (Array.isArray(locationIds) && locationIds.length > 0) {
        await prisma.location.updateMany({
          where: { id: { in: locationIds } },
          data: { locationHeadId: user.id },
        });
      }
    }
    // If creating a Country Head, optionally link country access
    if (validatedData.role === 'COUNTRY_HEAD') {
      const { countryId } = validatedData as any;
      if (countryId) {
        try {
          await prisma.user.update({
            where: { id: user.id },
            data: { countries: { set: [{ id: countryId }] } },
          });
        } catch (e) {
          // ignore linking errors, continue
        }
      }
    }

    // Issue a password reset token and send email to the new user
    try {
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24h
      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          token,
          expiresAt,
        },
      });

      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const resetLink = `${appUrl}/reset-password?token=${token}`;
      await sendMail({
        to: user.email,
        subject: 'Set your password',
        html: `<p>Hello ${user.firstName},</p>
               <p>Your account has been created. Please set your password using the link below:</p>
               <p><a href="${resetLink}">Set Password</a></p>
               <p>This link will expire in 24 hours.</p>`,
        text: `Hello ${user.firstName},\n\nYour account has been created. Set your password: ${resetLink}\n\nThis link expires in 24 hours.`,
      });
    } catch (e) {
      console.warn('[POST /api/admin/users] Failed to send reset email:', e);
    }

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error creating user:', error);
    return NextResponse.json(
      { error: 'Failed to create user' },
      { status: 500 }
    );
  }
}

// PUT /api/admin/users/:id
const updateUserSchema = z.object({
  firstName: z.string().min(2).optional(),
  lastName: z.string().min(2).optional(),
  email: z.string().email().optional(),
  role: z.enum(['ADMIN','COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST']).optional(),
  commissionPercentage: z
    .number({ invalid_type_error: 'commissionPercentage must be a number' })
    .min(0, 'Commission must be at least 0%')
    .max(100, 'Commission cannot exceed 100%')
    .optional(),
});

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const validatedData = updateUserSchema.parse(body);

    const updateData: any = {
      ...validatedData,
    };
    
    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: params.id },
      include: { role: { select: { name: true } } },
    });

    if (!existingUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Disallow editing CUSTOMER users entirely
    if (existingUser.role?.name === 'CUSTOMER') {
      return NextResponse.json(
        { error: 'Editing Customer users is not allowed.' },
        { status: 400 }
      );
    }

    // Update user
    const user = await prisma.user.update({
    where: { id: params.id },
    data: updateData,
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      commissionPercentage: true,
      role: true,
      createdAt: true,
    },
  });

    return NextResponse.json(user);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error updating user:', error);
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/users/:id
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: params.id },
    });

    if (!existingUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Delete user
    await prisma.user.delete({
      where: { id: params.id },
    });

    return NextResponse.json(
      { message: 'User deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting user:', error);
    return NextResponse.json(
      { error: 'Failed to delete user' },
      { status: 500 }
    );
  }
}