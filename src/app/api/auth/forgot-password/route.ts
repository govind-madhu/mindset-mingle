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

    // Find user by email and check if they have OAuth accounts
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        passwordHash: true,
        accounts: {
          select: {
            provider: true,
          },
        },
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

    // Check if user has a Google OAuth account
    const hasGoogleAccount = user.accounts.some(account => account.provider === 'google');
    
    if (hasGoogleAccount && !user.passwordHash) {
      console.log('[forgot-password] User has Google account and no password, sending different message');
      return NextResponse.json({
        message: 'This email is associated with a Google account. Please sign in using Google OAuth instead.',
        isGoogleAccount: true,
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
            <title>Reset Your Password - Mindset Mingle</title>
          </head>
          <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif; background-color: #f8fafc; line-height: 1.6;">
            <table role="presentation" style="width: 100%; border-collapse: collapse; margin: 0; padding: 0;">
              <tr>
                <td align="center" style="padding: 40px 20px;">
                  <table role="presentation" style="max-width: 600px; width: 100%; border-collapse: collapse; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); overflow: hidden;">
                    
                    <!-- Header with Logo -->
                    <tr>
                      <td style="padding: 32px 40px 24px 40px; text-align: center; background-color: #ffffff; border-bottom: 1px solid #e2e8f0;">
                        <div style="display: inline-block; margin-bottom: 16px;">
                          <span style="font-size: 28px; margin-right: 8px;">🧠</span>
                          <span style="font-size: 24px; font-weight: bold; color: #0f172a;">Mindset Mingle</span>
                        </div>
                        <h1 style="margin: 0; color: #334155; font-size: 24px; font-weight: 600; line-height: 1.25;">Reset Your Password</h1>
                        <p style="margin: 8px 0 0 0; font-size: 16px; color: #64748b;">We'll help you get back into your account</p>
                      </td>
                    </tr>
                    
                    <!-- Body Content -->
                    <tr>
                      <td style="padding: 32px 40px;">
                        <p style="margin: 0 0 24px 0; font-size: 16px; line-height: 1.6; color: #475569;">
                          Hello <strong style="color: #0f172a;">${user.firstName} ${user.lastName}</strong>,
                        </p>
                        
                        <p style="margin: 0 0 24px 0; font-size: 16px; line-height: 1.6; color: #475569;">
                          We received a request to reset your password for your Mindset Mingle account. If you didn't make this request, you can safely ignore this email.
                        </p>
                        
                        <p style="margin: 0 0 32px 0; font-size: 16px; line-height: 1.6; color: #475569;">
                          To reset your password, click the button below:
                        </p>
                        
                        <!-- Reset Button -->
                        <table role="presentation" style="margin: 0 auto 32px auto;">
                          <tr>
                            <td style="border-radius: 8px; background-color: #0d9488; box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);">
                              <a href="${resetLink}" 
                                 style="display: inline-block; padding: 14px 28px; font-size: 16px; color: #ffffff; text-decoration: none; font-weight: 600; border-radius: 8px; transition: all 0.2s ease-in-out;">
                                Reset Your Password
                              </a>
                            </td>
                          </tr>
                        </table>
                        
                        <!-- Alternative Link -->
                        <div style="margin: 24px 0; padding: 20px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
                          <p style="margin: 0 0 12px 0; font-size: 14px; line-height: 1.4; color: #64748b; font-weight: 500;">
                            Having trouble with the button? Copy and paste this link:
                          </p>
                          <p style="margin: 0; font-size: 13px; line-height: 1.4; color: #0d9488; word-break: break-all; font-family: monospace; background-color: #ffffff; padding: 8px 12px; border-radius: 4px; border: 1px solid #cbd5e1;">
                            ${resetLink}
                          </p>
                        </div>
                        
                        <!-- Security Notice -->
                        <div style="margin: 24px 0; padding: 16px; background-color: #fef3cd; border: 1px solid #fbbf24; border-radius: 8px; border-left: 4px solid #f59e0b;">
                          <p style="margin: 0; font-size: 14px; line-height: 1.4; color: #92400e;">
                            <strong>🔒 Security Notice:</strong> This link expires in 1 hour and can only be used once. If you need a new link, please request another password reset.
                          </p>
                        </div>
                        
                        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;">
                        
                        <p style="margin: 0; font-size: 14px; line-height: 1.5; color: #64748b;">
                          If you have any questions or concerns, please don't hesitate to contact our support team. We're here to help!
                        </p>
                      </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                      <td style="padding: 24px 40px; background-color: #f1f5f9; text-align: center; border-top: 1px solid #e2e8f0;">
                        <p style="margin: 0 0 8px 0; font-size: 14px; color: #64748b; font-weight: 500;">
                          &copy; ${new Date().getFullYear()} Mindset Mingle. All rights reserved.
                        </p>
                        <p style="margin: 0; font-size: 13px; color: #94a3b8;">
                          Discover Amazing Local Tours & Experiences Around the World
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
        text: `🧠 Mindset Mingle - Reset Your Password

Hello ${user.firstName} ${user.lastName},

We received a request to reset your password for your Mindset Mingle account. If you didn't make this request, you can safely ignore this email.

To reset your password, click or copy this link into your browser:
${resetLink}

🔒 SECURITY NOTICE:
- This link expires in 1 hour for your security
- It can only be used once
- If you need a new link, please request another password reset

If you have any questions or concerns, please contact our support team.

---
© ${new Date().getFullYear()} Mindset Mingle. All rights reserved.
Discover Amazing Local Tours & Experiences Around the World`,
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
