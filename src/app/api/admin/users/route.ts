import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { sendMail } from '@/lib/mailer';
import { requireAuth, getApiUser } from '@/lib/apiAuth';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

// GET /api/admin/users
export async function GET(request: Request) {
  const startTime = Date.now();
  try {
    // Require authentication with admin privileges
    const authResult = await requireAuth(request, ['ADMIN', 'SUPER_ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER']);
    if (authResult.error) return authResult.error;
    const authUser = authResult.user!;
    const requesterRole = authUser.role;
    const requesterCountryId = authUser.locationCountryId;
    const requesterLocationIds = authUser.locationIds || [];

    // Pagination params
    const url = new URL(request.url);
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
    const limit = Math.max(1, Math.min(100, parseInt(url.searchParams.get('limit') || '10', 10)));
    const skip = (page - 1) * limit;
    const search = url.searchParams.get('search') || '';
    const roleFilter = url.searchParams.get('role');

    // Build where clause based on role
    let where: any = undefined;

    // ADMIN sees all users - skip expensive queries
    if (requesterRole === 'ADMIN' || requesterRole === 'SUPER_ADMIN') {
      // where remains undefined = all users
      if (roleFilter) {
        where = { role: { name: roleFilter } };
      }
    } else if (requesterRole === 'COUNTRY_HEAD' && requesterCountryId) {
      // Get all host IDs from experiences in this country
      const experienceHosts = await prisma.experience.findMany({
        where: { countryId: requesterCountryId },
        select: { hostId: true },
        distinct: ['hostId']
      });

      // Get all host IDs from events in locations in this country
      const eventHosts = await prisma.event.findMany({
        where: {
          location: { countryId: requesterCountryId }
        },
        select: { hostId: true },
        distinct: ['hostId']
      });

      // Combine and deduplicate host IDs
      const hostIds = [...new Set([
        ...experienceHosts.map(e => e.hostId),
        ...eventHosts.map(e => e.hostId)
      ])];

      // Country Head sees SUBLOCATION_PARTNER users and HOST users who have experiences/events in their country
      where = {
        OR: [
          // Include SUBLOCATION_PARTNER users in their country
          {
            locationCountryId: requesterCountryId,
            role: { name: 'SUBLOCATION_PARTNER' }
          },
          // Include HOST users who have experiences/events in this country
          ...(hostIds.length > 0 ? [{
            id: { in: hostIds },
            role: { name: 'HOST' }
          }] : [])
        ]
      };
    } else if (requesterRole === 'SUBLOCATION_PARTNER' && requesterLocationIds.length > 0) {
      // Get all host IDs from experiences in these locations
      const experienceHosts = await prisma.experience.findMany({
        where: { locationId: { in: requesterLocationIds } },
        select: { hostId: true },
        distinct: ['hostId']
      });

      // Get all host IDs from events in these locations
      const eventHosts = await prisma.event.findMany({
        where: { locationId: { in: requesterLocationIds } },
        select: { hostId: true },
        distinct: ['hostId']
      });

      // Combine and deduplicate host IDs
      const hostIds = [...new Set([
        ...experienceHosts.map(e => e.hostId),
        ...eventHosts.map(e => e.hostId)
      ])];

      // Sub Location Partner sees HOST users who have experiences/events in their locations
      if (hostIds.length > 0) {
        where = {
          id: { in: hostIds },
          role: { name: 'HOST' }
        };
      } else {
        // No hosts found, return empty result
        where = {
          id: 'non-existent-id' // This will return no results
        };
      }
    }

    // Add search filter if provided
    if (search && search.trim()) {
      const searchFilter = {
        OR: [
          { firstName: { contains: search, mode: 'insensitive' as const } },
          { lastName: { contains: search, mode: 'insensitive' as const } },
          { email: { contains: search, mode: 'insensitive' as const } },
        ],
      };

      if (where) {
        // Combine existing where clause with search
        where = {
          AND: [where, searchFilter],
        };
      } else {
        // No role-based filtering, just search
        where = searchFilter;
      }
    }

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
          partner: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));
    const duration = Date.now() - startTime;
    console.log(`[GET /api/admin/users] Role: ${requesterRole}, Page: ${page}, Search: "${search}", Users: ${users.length}, Duration: ${duration}ms`);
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
  role: z.enum(['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST']),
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

    // Get creator info using unified auth helper
    const authUser = await getApiUser(request);
    const createdById = authUser?.userId;
    const creatorRole = authUser?.role;

    // Validate commission rate permissions
    // ADMIN can set commission for all roles
    // COUNTRY_HEAD can set commission for SUBLOCATION_PARTNER and HOST
    // SUBLOCATION_PARTNER can set commission for HOST only
    // HOST cannot set commission rates
    if (validatedData.commissionPercentage !== undefined && validatedData.commissionPercentage > 0) {
      if (creatorRole === 'COUNTRY_HEAD') {
        if (!['SUBLOCATION_PARTNER', 'HOST'].includes(validatedData.role)) {
          return NextResponse.json(
            { error: 'Country Heads can only set commission rates for Sub Location Partners and Hosts' },
            { status: 403 }
          );
        }
      } else if (creatorRole === 'SUBLOCATION_PARTNER') {
        if (validatedData.role !== 'HOST') {
          return NextResponse.json(
            { error: 'Sub Location Partners can only set commission rates for Hosts' },
            { status: 403 }
          );
        }
      } else if (creatorRole === 'HOST') {
        return NextResponse.json(
          { error: 'Hosts cannot set commission rates' },
          { status: 403 }
        );
      }
    }

    const existingUser = await prisma.user.findUnique({ where: { email: validatedData.email } });
    if (existingUser) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 400 });
    }

    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(validatedData.password, saltRounds);

    // Generate email verification token for admin-created users
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const user = await prisma.user.create({
      data: {
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        email: validatedData.email,
        passwordHash: hashedPassword,
        verificationToken,
        verificationTokenExpiry,
        emailVerified: null,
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
        try { await prisma.user.update({ where: { id: user.id }, data: { countries: { set: [{ id: countryId }] } } }); } catch { }
      }
      if (Array.isArray(locationIds) && locationIds.length > 0) {
        await prisma.location.updateMany({ where: { id: { in: locationIds } }, data: { locationHeadId: user.id } });
      }
    }
    if (validatedData.role === 'COUNTRY_HEAD') {
      const { countryId } = validatedData as any;
      if (countryId) {
        try {
          await prisma.user.update({ where: { id: user.id }, data: { countries: { set: [{ id: countryId }] } } });
          await prisma.country.update({ where: { id: countryId }, data: { countryHeadId: user.id } });
        } catch (e) { console.error("Could not update country with new Head", e); }
      }
    }

    try {
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24);
      console.log('[POST /api/admin/users] Creating password reset token:', { token, userId: user.id, expiresAt });
      await prisma.passwordResetToken.create({ data: { userId: user.id, token, expiresAt } });
      console.log('[POST /api/admin/users] Password reset token created successfully');
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const resetLink = `${appUrl}/reset-password?token=${token}`;
      const verificationLink = `${appUrl}/auth/verify-email?token=${verificationToken}`;
      console.log('[POST /api/admin/users] Reset link:', resetLink);

      // Send user addition completed email
      await sendMail({
        to: user.email,
        subject: 'Welcome to Mindset Mingle!',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>User Addition Completed</title>
          </head>
          <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
            <table role="presentation" style="width: 100%; border-collapse: collapse;">
              <tr>
                <td align="center" style="padding: 40px 0;">
                  <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                      <td style="padding: 40px 40px 20px 40px; text-align: center; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 8px 8px 0 0;">
                        <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: bold;">Welcome to Mindset Mingle!</h1>
                      </td>
                    </tr>
                    
                    <!-- Body -->
                    <tr>
                      <td style="padding: 40px;">
                        <h2 style="margin: 0 0 20px 0; color: #333333; font-size: 20px;">User Addition Completed</h2>
                        
                        <p style="margin: 0 0 20px 0; font-size: 16px; line-height: 24px; color: #333333;">
                          Hello <strong>${user.firstName} ${user.lastName}</strong>,
                        </p>
                        
                        <p style="margin: 0 0 20px 0; font-size: 16px; line-height: 24px; color: #333333;">
                          Your account has been successfully created in the Mindset Mingle platform!
                        </p>
                        
                        <div style="background-color: #f8f9fa; border-left: 4px solid #667eea; padding: 15px; margin: 20px 0;">
                          <p style="margin: 0 0 10px 0; font-size: 14px; color: #666666;"><strong>Account Details:</strong></p>
                          <p style="margin: 5px 0; font-size: 14px; color: #333333;">📧 Email: ${user.email}</p>
                          <p style="margin: 5px 0; font-size: 14px; color: #333333;">👤 Role: ${validatedData.role}</p>
                          ${user.phone ? `<p style="margin: 5px 0; font-size: 14px; color: #333333;">📱 Phone: ${user.phone}</p>` : ''}
                        </div>
                        
                        <p style="margin: 20px 0; font-size: 16px; line-height: 24px; color: #333333;">
                          To get started, please verify your email address and set your password.
                        </p>

                        <!-- Verify Email Button -->
                        <table role="presentation" style="margin: 20px auto 10px;">
                          <tr>
                            <td style="border-radius: 6px; background: linear-gradient(135deg, #14b8a6 0%, #0f766e 100%);">
                              <a href="${verificationLink}" 
                                 style="display: inline-block; padding: 14px 36px; font-size: 16px; color: #ffffff; text-decoration: none; font-weight: bold; border-radius: 6px;">
                                Verify Email
                              </a>
                            </td>
                          </tr>
                        </table>
                        
                        <!-- Button -->
                        <table role="presentation" style="margin: 20px auto;">
                          <tr>
                            <td style="border-radius: 6px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
                              <a href="${resetLink}" 
                                 style="display: inline-block; padding: 16px 40px; font-size: 16px; color: #ffffff; text-decoration: none; font-weight: bold; border-radius: 6px;">
                                Set Your Password
                              </a>
                            </td>
                          </tr>
                        </table>

                        <p style="margin: 10px 0 20px 0; font-size: 14px; line-height: 20px; color: #666666;">
                          If the verify button doesn't work, copy and paste this link into your browser:
                        </p>

                        <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 20px; color: #14b8a6; word-break: break-all;">
                          ${verificationLink}
                        </p>
                        
                        <p style="margin: 30px 0 20px 0; font-size: 14px; line-height: 20px; color: #666666;">
                          If the button doesn't work, copy and paste this link into your browser:
                        </p>
                        
                        <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 20px; color: #667eea; word-break: break-all;">
                          ${resetLink}
                        </p>
                        
                        <p style="margin: 20px 0 0 0; font-size: 14px; line-height: 20px; color: #999999;">
                          <strong>Note:</strong> The verification and password links expire in 24 hours for security reasons.
                        </p>
                        
                        <hr style="border: none; border-top: 1px solid #eeeeee; margin: 30px 0;">
                        
                        <p style="margin: 0; font-size: 14px; line-height: 20px; color: #999999;">
                          If you didn't request this account, please ignore this email or contact our support team.
                        </p>
                      </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                      <td style="padding: 30px 40px; background-color: #f8f8f8; border-radius: 0 0 8px 8px; text-align: center;">
                        <p style="margin: 0 0 10px 0; font-size: 14px; color: #999999;">
                          &copy; ${new Date().getFullYear()} Mindset Mingle. All rights reserved.
                        </p>
                        <p style="margin: 0; font-size: 12px; color: #999999;">
                          Discover Amazing Local Tours & Activities
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
          </html>
        `,
        text: `User Addition Completed

Hello ${user.firstName} ${user.lastName},

Your account has been successfully created in the Mindset Mingle platform!

Account Details:
- Email: ${user.email}
- Role: ${validatedData.role}
${user.phone ? `- Phone: ${user.phone}` : ''}

To get started, please set your password by visiting the link below:
${resetLink}

Note: This link will expire in 24 hours for security reasons.

If you didn't request this account, please ignore this email or contact our support team.

&copy; ${new Date().getFullYear()} Mindset Mingle. All rights reserved.
`,
      });
    } catch (e) {
      console.warn('[POST /api/admin/users] Failed to send user addition email:', e);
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