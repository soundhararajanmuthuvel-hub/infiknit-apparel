import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { prisma } from '@infiknit/database';

export const dynamic = 'force-dynamic';

const resetSchema = z.object({
  token: z.string().min(32, 'Invalid reset token'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128)
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      const first = Object.values(parsed.error.flatten().fieldErrors).flat()[0] as string;
      return NextResponse.json(
        { success: false, error: first || 'Invalid reset request.' },
        { status: 400 }
      );
    }

    const { token, password } = parsed.data;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const candidates = await prisma.auditLog.findMany({
      where: { action: 'PASSWORD_RESET_TOKEN' },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    const match = candidates.find((c) => {
      if (!c.details) return false;
      try {
        const d = JSON.parse(c.details);
        return d.tokenHash === tokenHash;
      } catch {
        return false;
      }
    });

    if (!match || !match.details || !match.userId) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired password reset link.' },
        { status: 400 }
      );
    }

    const meta = JSON.parse(match.details) as { tokenHash: string; expiresAt: number; used: boolean };
    if (meta.used || Date.now() > meta.expiresAt) {
      return NextResponse.json(
        { success: false, error: 'This password reset link has expired or has already been used.' },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: match.userId! },
        data: { passwordHash }
      });

      await tx.auditLog.update({
        where: { id: match.id },
        data: { details: JSON.stringify({ ...meta, used: true }) }
      });

      await tx.auditLog.create({
        data: {
          userId: match.userId!,
          action: 'PASSWORD_RESET',
          module: 'auth',
          recordId: match.userId!,
          details: 'Password reset completed via one-time token'
        }
      });
    });

    return NextResponse.json({
      success: true,
      message: 'Your password has been reset successfully. You can now sign in.'
    });
  } catch (error) {
    console.error('POST /api/v1/auth/reset-password error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to reset password.' },
      { status: 500 }
    );
  }
}
