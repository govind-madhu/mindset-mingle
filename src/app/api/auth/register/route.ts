import { NextResponse } from 'next/server';
import { PrismaClient, UserRole } from '@prisma/client';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { sendMail } from '@/lib/mailer';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

// Accept either firstName/lastName (preferred) or legacy name
const registerSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  name: z.string().min(2).optional(),
  email: z.string().email(),
  password: z.string().min(8),
  acceptedTC: z.boolean().refine(val => val === true, {
    message: 'You must accept the Terms & Conditions to register',
  }),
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

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Create user with hashed password
    const user = await prisma.user.create({
      data: {
        firstName,
        lastName,
        email: normalizedEmail,
        passwordHash: hashedPassword,
        verificationToken,
        verificationTokenExpiry,
        emailVerified: false,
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

    // Send verification email
    const verificationLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/auth/verify-email?token=${verificationToken}`;
    
    try {
      await sendMail({
        to: normalizedEmail,
        subject: 'Verify Your Mindset Mingle Email',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #14b8a6;">Welcome to Mindset Mingle, ${firstName}!</h2>
            <p style="color: #333; line-height: 1.6;">
              Thank you for creating an account. To complete your registration, please verify your email address by clicking the button below.
            </p>
            <div style="margin: 30px 0; text-align: center;">
              <a href="${verificationLink}" style="display: inline-block; background: linear-gradient(135deg, #14b8a6 0%, #0d9488 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                Verify Email
              </a>
            </div>
            <p style="color: #666; font-size: 14px;">
              Or copy and paste this link in your browser:<br />
              <code style="background: #f0f0f0; padding: 2px 6px; border-radius: 3px;">${verificationLink}</code>
            </p>
            <p style="color: #666; font-size: 14px;">
              This link will expire in 24 hours.
            </p>
            <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;" />
            <p style="color: #999; font-size: 12px;">
              If you didn't create this account, you can safely ignore this email.
            </p>
          </div>
        `,
        text: `Welcome to Mindset Mingle! Please verify your email by visiting: ${verificationLink}`,
      });
    } catch (emailError) {
      console.error('Failed to send verification email:', emailError);
      // Don't fail the registration if email sending fails
    }

    return NextResponse.json({
      message: 'User registered successfully. Please check your email to verify your account.',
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