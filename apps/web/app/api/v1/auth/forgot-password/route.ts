import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '@infiknit/database';
import { sendInvoiceEmail, isEmailConfigured } from '@/lib/email';

export const dynamic = 'force-dynamic';

const forgotSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address')
});

const GENERIC_MSG = 'If an account exists with this email address, a password reset link has been sent.';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, fullName: true, isActive: true }
    });

    if (user && user.isActive && isEmailConfigured()) {
      const token = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const expiresAt = Date.now() + 15 * 60 * 1000;

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'PASSWORD_RESET_TOKEN',
          module: 'auth',
          recordId: user.id,
          details: JSON.stringify({ tokenHash, expiresAt, used: false })
        }
      });

      const origin = req.headers.get('origin') || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001';
      const resetUrl = `${origin}/reset-password?token=${token}`;

      await sendInvoiceEmail({
        to: user.email,
        subject: 'InfiKnit Apparel – Password Reset Request',
        text: `Hello ${user.fullName},\n\nWe received a request to reset your InfiKnit Apparel password.\n\nReset Link (valid for 15 minutes):\n${resetUrl}\n\nIf you did not request this, please ignore this email.\n\nRegards,\nInfiKnit Apparel`,
        html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;">
          <h2 style="color:#101F30;margin-top:0;">InfiKnit Apparel</h2>
          <p>Hello ${user.fullName},</p>
          <p>We received a request to reset your password. This link expires in <strong>15 minutes</strong>.</p>
          <p style="margin:24px 0;"><a href="${resetUrl}" style="background:#101F30;color:#fff;padding:12px 20px;text-decoration:none;border-radius:4px;font-weight:bold;">Reset Password</a></p>
          <p style="font-size:12px;color:#6b7280;">If you did not request a password reset, you can safely ignore this email.</p>
        </div>`
      });
    }

    return NextResponse.json({ success: true, message: GENERIC_MSG });
  } catch (error) {
    console.error('POST /api/v1/auth/forgot-password error:', error);
    return NextResponse.json({ success: true, message: GENERIC_MSG });
  }
}
