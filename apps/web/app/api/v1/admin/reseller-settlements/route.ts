import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

const createSettlementSchema = z.object({
  commissionId: z.string().uuid('Invalid commission ID'),
  settlementReference: z.string().trim().min(3, 'Settlement reference is required').max(100),
  paymentDate: z.string().min(1, 'Payment date is required'),
  notes: z.string().trim().max(1000).optional()
});

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'payments:approve');
  if ('errorResponse' in auth) return auth.errorResponse;

  const [settlements, eligibleCommissions] = await Promise.all([
    prisma.resellerCommissionSettlement.findMany({
      include: {
        resellerBusiness: { select: { id: true, companyName: true } },
        commission: { select: { id: true, enquiryId: true, quotationId: true, commissionAmount: true, status: true } }
      },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.resellerCommission.findMany({
      where: { status: { in: ['APPROVED', 'EARNED'] } },
      include: {
        resellerBusiness: { select: { id: true, companyName: true } }
      },
      orderBy: { createdAt: 'desc' }
    })
  ]);

  return NextResponse.json({
    success: true,
    data: { settlements, eligibleCommissions }
  });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'payments:approve');
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;

  try {
    const body = await req.json();
    const parsed = createSettlementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.errors[0]?.message || 'Invalid settlement payload.' },
        { status: 400 }
      );
    }

    const { commissionId, settlementReference, paymentDate, notes } = parsed.data;

    const commission = await prisma.resellerCommission.findUnique({
      where: { id: commissionId }
    });

    if (!commission) {
      return NextResponse.json({ success: false, error: 'Commission record not found.' }, { status: 404 });
    }
    if (commission.status === 'SETTLED') {
      return NextResponse.json({ success: false, error: 'Commission is already settled.' }, { status: 409 });
    }
    if (commission.status !== 'EARNED' && commission.status !== 'APPROVED') {
      return NextResponse.json(
        { success: false, error: `Commission in status ${commission.status} cannot be settled.` },
        { status: 400 }
      );
    }

    const existingRef = await prisma.resellerCommissionSettlement.findUnique({
      where: { settlementReference }
    });
    if (existingRef) {
      return NextResponse.json({ success: false, error: 'Duplicate settlement reference.' }, { status: 409 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const settlement = await tx.resellerCommissionSettlement.create({
        data: {
          resellerBusinessId: commission.resellerBusinessId,
          commissionId: commission.id,
          amount: commission.commissionAmount,
          settlementReference,
          paymentDate: new Date(paymentDate),
          status: 'COMPLETED',
          notes: notes || null,
          settledBy: session.userId
        }
      });

      await tx.resellerCommission.update({
        where: { id: commission.id },
        data: { status: 'SETTLED' }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'RESELLER_COMMISSION_SETTLED',
          module: 'RESELLER_SETTLEMENT',
          recordId: settlement.id,
          details: JSON.stringify({
            commissionId: commission.id,
            resellerBusinessId: commission.resellerBusinessId,
            amount: commission.commissionAmount,
            settlementReference
          })
        }
      });

      return settlement;
    });

    return NextResponse.json({ success: true, data: result }, { status: 201 });
  } catch (error) {
    console.error('Create commission settlement error:', error);
    return NextResponse.json({ success: false, error: 'Failed to record commission settlement.' }, { status: 500 });
  }
}
