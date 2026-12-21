import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;

  if (!session.businessId) {
    return NextResponse.json({ success: false, error: 'Reseller business not found.' }, { status: 403 });
  }

  const [commissions, settlements] = await Promise.all([
    prisma.resellerCommission.findMany({
      where: { resellerBusinessId: session.businessId },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.resellerCommissionSettlement.findMany({
      where: { resellerBusinessId: session.businessId },
      orderBy: { createdAt: 'desc' }
    })
  ]);

  return NextResponse.json({
    success: true,
    data: { commissions, settlements }
  });
}
