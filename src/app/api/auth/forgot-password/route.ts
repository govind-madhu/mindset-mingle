import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';
import { sendMail } from '@/lib/mailer';
import { z } from 'zod';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = forgotPasswordSchema.parse(body);

    console.log('[forgot-password] Request for email:', email);

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
      },
    });

    // Always return success to prevent email enumeration attacks
    // (Don't reveal if email exists or not)
    if (!user) {
      console.log('[forgot-password] User not found, but returning success');
      return NextResponse.json({
        message: 'If an account exists with this email, you will receive a password reset link.',
      });
    }

    // Delete any existing tokens for this user
    await prisma.passwordResetToken.deleteMany({
      where: { userId: user.id },
    });

    // Generate new reset token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour expiry

    console.log('[forgot-password] Creating reset token for user:', user.id);

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt,
      },
    });

    // Generate reset link
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const resetLink = `${appUrl}/reset-password?token=${token}`;

    console.log('[forgot-password] Reset link:', resetLink);

    // Send email
    try {
      await sendMail({
        to: user.email,
        subject: 'Reset Your Password - Mindset Mingle',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Reset Your Password</title>
          </head>
          <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
            <table role="presentation" style="width: 100%; border-collapse: collapse;">
              <tr>
                <td align="center" style="padding: 40px 0;">
                  <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                      <td style="padding: 40px 40px 20px 40px; text-align: center; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 8px 8px 0 0;">
                        <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: bold;">Reset Your Password</h1>
                      </td>
                    </tr>
                    
                    <!-- Body -->
                    <tr>
                      <td style="padding: 40px;">
                        <p style="margin: 0 0 20px 0; font-size: 16px; line-height: 24px; color: #333333;">
                          Hello <strong>${user.firstName} ${user.lastName}</strong>,
                        </p>
                        
                        <p style="margin: 0 0 20px 0; font-size: 16px; line-height: 24px; color: #333333;">
                          We received a request to reset your password for your Mindset Mingle account.
                        </p>
                        
                        <p style="margin: 0 0 30px 0; font-size: 16px; line-height: 24px; color: #333333;">
                          Click the button below to reset your password:
                        </p>
                        
                        <!-- Button -->
                        <table role="presentation" style="margin: 0 auto;">
                          <tr>
                            <td style="border-radius: 6px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
                              <a href="${resetLink}" 
                                 style="display: inline-block; padding: 16px 40px; font-size: 16px; color: #ffffff; text-decoration: none; font-weight: bold; border-radius: 6px;">
                                Reset Password
                              </a>
                            </td>
                          </tr>
                        </table>
                        
                        <p style="margin: 30px 0 20px 0; font-size: 14px; line-height: 20px; color: #666666;">
                          If the button doesn't work, copy and paste this link into your browser:
                        </p>
                        
                        <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 20px; color: #667eea; word-break: break-all;">
                          ${resetLink}
                        </p>
                        
                        <p style="margin: 20px 0 0 0; font-size: 14px; line-height: 20px; color: #999999;">
                          <strong>Note:</strong> This link will expire in 1 hour for security reasons.
                        </p>
                        
                        <hr style="border: none; border-top: 1px solid #eeeeee; margin: 30px 0;">
                        
                        <p style="margin: 0; font-size: 14px; line-height: 20px; color: #999999;">
                          If you didn't request a password reset, please ignore this email or contact our support team if you have concerns.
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
        text: `Reset Your Password

Hello ${user.firstName} ${user.lastName},

We received a request to reset your password for your Mindset Mingle account.

Click the link below to reset your password:
${resetLink}

Note: This link will expire in 1 hour for security reasons.

If you didn't request a password reset, please ignore this email or contact our support team if you have concerns.

© ${new Date().getFullYear()} Mindset Mingle. All rights reserved.
Discover Amazing Local Tours & Activities`,
      });

      console.log('[forgot-password] Email sent successfully');
    } catch (emailError) {
      console.error('[forgot-password] Failed to send email:', emailError);
      // Don't fail the request if email fails
    }

    return NextResponse.json({
      message: 'If an account exists with this email, you will receive a password reset link.',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid email address', details: error.errors },
        { status: 400 }
      );
    }
    console.error('[forgot-password] Error:', error);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
