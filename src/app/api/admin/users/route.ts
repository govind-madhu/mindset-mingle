import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { sendMail } from '@/lib/mailer';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

// GET /api/admin/users
export async function GET(request: Request) {
  try {
    // Decode requester from auth-token cookie to apply role-based filtering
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
        const me = await prisma.user.findUnique({
          where: { id: requesterId },
          include: { role: { select: { name: true } } },
        });
        requesterRole = me?.role?.name;
      } catch {}
    }

    const restrictByCreatorUpdater =
      requesterRole === 'COUNTRY_HEAD' || requesterRole === 'SUBLOCATION_PARTNER';

    // Pagination params
    const url = new URL(request.url);
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
    const limit = Math.max(1, Math.min(100, parseInt(url.searchParams.get('limit') || '10', 10)));
    const skip = (page - 1) * limit;

    const where = restrictByCreatorUpdater && requesterId
      ? { OR: [{ createdById: requesterId }, { updatedById: requesterId }] }
      : undefined;

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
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
        skip,
        take: limit,
      }),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));
    return NextResponse.json({ users, pagination: { page, limit, total, totalPages } });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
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
  profilePicture: z.string().url().optional(),
  countryId: z.string().optional(),
  locationIds: z.array(z.string()).optional(),
}).superRefine((data, ctx) => {
  if (data.role === 'COUNTRY_HEAD') {
    if (!data.countryId) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['countryId'], message: 'countryId is required when role is COUNTRY_HEAD' });
    }
  }
  if (data.role === 'SUBLOCATION_PARTNER') {
    if (!data.countryId) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['countryId'], message: 'countryId is required when role is SUBLOCATION_PARTNER' });
    }
    if (!Array.isArray(data.locationIds) || data.locationIds.length === 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['locationIds'], message: 'At least one locationId is required when role is SUBLOCATION_PARTNER' });
    }
  }
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log('[POST /api/admin/users] Incoming body:', { ...body, password: body?.password ? '***' : undefined });
    const validatedData = createUserSchema.parse(body);

    // Decode creator from auth-token cookie
    let createdById: string | undefined = undefined;
    try {
      const cookieHeader = request.headers.get('cookie') || '';
      const token = cookieHeader
        .split(';')
        .map((c) => c.trim())
        .find((c) => c.startsWith('auth-token='))
        ?.split('=')[1];
      if (token) {
        const decoded: any = jwt.verify(token, process.env.JWT_SECRET!);
        createdById = decoded?.userId;
      }
    } catch {}

    const existingUser = await prisma.user.findUnique({ where: { email: validatedData.email } });
    if (existingUser) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 400 });
    }

    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(validatedData.password, saltRounds);

    const user = await prisma.user.create({
      data: {
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        email: validatedData.email,
        passwordHash: hashedPassword,
        phone: validatedData.phone,
        commissionPercentage: validatedData.commissionPercentage ?? 0,
        profilePicture: validatedData.profilePicture,
        role: { connect: { name: validatedData.role } },
        ...(createdById ? { createdBy: { connect: { id: createdById } } } : {}),
        ...(validatedData.role === 'SUBLOCATION_PARTNER'
          ? { locationCountryId: validatedData.countryId ?? null, locationIds: Array.isArray(validatedData.locationIds) ? validatedData.locationIds : [] }
          : validatedData.role === 'COUNTRY_HEAD'
          ? { locationCountryId: validatedData.countryId ?? null }
          : {}),
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        commissionPercentage: true,
        profilePicture: true,
        role: true,
        createdAt: true,
      },
    });

    if (validatedData.role === 'SUBLOCATION_PARTNER') {
      const { countryId, locationIds } = validatedData as any;
      if (countryId) {
        try { await prisma.user.update({ where: { id: user.id }, data: { countries: { set: [{ id: countryId }] } } }); } catch {}
      }
      if (Array.isArray(locationIds) && locationIds.length > 0) {
        await prisma.location.updateMany({ where: { id: { in: locationIds } }, data: { locationHeadId: user.id } });
      }
    }
    if (validatedData.role === 'COUNTRY_HEAD') {
      const { countryId } = validatedData as any;
      if (countryId) {
        try { await prisma.user.update({ where: { id: user.id }, data: { countries: { set: [{ id: countryId }] } } }); } catch {}
      }
    }

    try {
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24);
      await prisma.passwordResetToken.create({ data: { userId: user.id, token, expiresAt } });
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const resetLink = `${appUrl}/reset-password?token=${token}`;
      await sendMail({
        to: user.email,
        subject: 'Set your password',
        html: `<p>Hello ${user.firstName},</p><p>Your account has been created. Please set your password using the link below:</p><p><a href="${resetLink}">Set Password</a></p><p>This link will expire in 24 hours.</p>`,
        text: `Hello ${user.firstName},\n\nYour account has been created. Set your password: ${resetLink}\n\nThis link expires in 24 hours.`,
      });
    } catch (e) {
      console.warn('[POST /api/admin/users] Failed to send reset email:', e);
    }

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input data', details: error.errors }, { status: 400 });
    }
    console.error('Error creating user:', error);
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
  }
}