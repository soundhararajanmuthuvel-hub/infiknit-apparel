import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';
import { sendInvoiceEmail, isEmailConfigured } from '@/lib/email';

export const dynamic = 'force-dynamic';

const requestOtpSchema = z.object({
  newEmail: z.string().trim().email('Please enter a valid email address').max(255)
});

const verifyOtpSchema = z.object({
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit code')
});

function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const { session } = auth;
    const body = await req.json();
    const parsed = requestOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    const newEmail = parsed.data.newEmail.toLowerCase();

    const existing = await prisma.user.findFirst({
      where: { email: newEmail, id: { not: session.userId } },
      select: { id: true }
    });
    if (existing) {
      return NextResponse.json(
        { success: false, error: 'This email address is already registered.' },
        { status: 409 }
      );
    }

    if (!isEmailConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Email service is not configured.' },
        { status: 503 }
      );
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    const otpHash = hashOtp(otp);
    const expiresAt = Date.now() + 10 * 60 * 1000;

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: 'EMAIL_CHANGE_OTP',
        module: 'auth',
        recordId: session.userId,
        details: JSON.stringify({ targetEmail: newEmail, otpHash, expiresAt, attempts: 0 })
      }
    });

    const mailRes = await sendInvoiceEmail({
      to: newEmail,
      subject: 'InfiKnit Apparel – Email Verification OTP',
      text: `Your InfiKnit Apparel email verification code is: ${otp}\n\nThis code expires in 10 minutes. If you did not request this change, please ignore this email.`
    });

    if (!mailRes.success) {
      return NextResponse.json(
        { success: false, error: mailRes.error || 'Failed to send verification OTP.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Verification OTP sent to ${newEmail}.`
    });
  } catch (error) {
    console.error('POST /api/v1/auth/me/email-otp error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to send verification OTP.' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const { session } = auth;
    const body = await req.json();
    const parsed = verifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'OTP must be a 6-digit code.' },
        { status: 400 }
      );
    }

    const latest = await prisma.auditLog.findFirst({
      where: { userId: session.userId, action: 'EMAIL_CHANGE_OTP' },
      orderBy: { createdAt: 'desc' }
    });

    if (!latest || !latest.details) {
      return NextResponse.json(
        { success: false, error: 'No pending email verification found. Please request a new OTP.' },
        { status: 400 }
      );
    }

    const meta = JSON.parse(latest.details) as {
      targetEmail: string;
      otpHash: string;
      expiresAt: number;
      attempts: number;
    };

    if (Date.now() > meta.expiresAt) {
      return NextResponse.json(
        { success: false, error: 'OTP has expired. Please request a new verification code.' },
        { status: 400 }
      );
    }

    if (meta.attempts >= 5) {
      return NextResponse.json(
        { success: false, error: 'Too many invalid attempts. Please request a new OTP.' },
        { status: 429 }
      );
    }

    if (hashOtp(parsed.data.otp) !== meta.otpHash) {
      await prisma.auditLog.update({
        where: { id: latest.id },
        data: { details: JSON.stringify({ ...meta, attempts: meta.attempts + 1 }) }
      });
      return NextResponse.json(
        { success: false, error: 'Invalid OTP code.' },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: session.userId },
        data: { email: meta.targetEmail, isEmailVerified: true }
      });
      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'EMAIL_CHANGE_VERIFIED',
          module: 'auth',
          recordId: session.userId,
          details: JSON.stringify({ newEmail: meta.targetEmail })
        }
      });
    });

    return NextResponse.json({
      success: true,
      message: 'Email address updated successfully.'
    });
  } catch (error) {
    console.error('PUT /api/v1/auth/me/email-otp error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to verify OTP.' },
      { status: 500 }
    );
  }
}
