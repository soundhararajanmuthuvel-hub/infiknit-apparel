import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'businesses:view');
  if ('errorResponse' in auth) return auth.errorResponse;

  const status = req.nextUrl.searchParams.get('status') || '';
  const search = req.nextUrl.searchParams.get('search')?.trim() || '';

  const where: any = {};
  if (status && status !== 'ALL') where.verificationStatus = status;
  if (search) {
    where.OR = [
      { companyName: { contains: search } },
      { city: { contains: search } }
    ];
  }

  const resellers = await prisma.business.findMany({
    where,
    include: {
      users: { select: { id: true, fullName: true, email: true, phone: true, isActive: true }, take: 1 },
      _count: { select: { orders: true, quotations: true } }
    },
    orderBy: { createdAt: 'desc' },
    take: 100
  });

  return NextResponse.json({ success: true, data: resellers });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission(req, 'businesses:approve');
  if ('errorResponse' in auth) return auth.errorResponse;

  const { session } = auth;
  const body = await req.json();
  const businessId = String(body?.businessId || '').trim();
  const action = String(body?.action || '').toUpperCase();

  if (!businessId) {
    return NextResponse.json({ success: false, error: 'businessId is required.' }, { status: 400 });
  }

  if (action === 'SET_PRICE') {
    const productId = String(body?.productId || '').trim();
    const unitPrice = Number(body?.unitPrice);
    if (!productId || !Number.isFinite(unitPrice) || unitPrice <= 0) {
      return NextResponse.json({ success: false, error: 'Valid productId and unitPrice > 0 are required.' }, { status: 400 });
    }

    const price = await prisma.resellerPrice.upsert({
      where: { businessId_productId: { businessId, productId } },
      update: { unitPrice, isActive: true },
      create: { businessId, productId, unitPrice, isActive: true }
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: 'SET_RESELLER_PRICE',
        module: 'resellers',
        recordId: price.id,
        details: JSON.stringify({ businessId, productId, unitPrice })
      }
    });

    return NextResponse.json({ success: true, message: 'Reseller price updated.', data: price });
  }

  if (!['APPROVE', 'REJECT', 'SUSPEND', 'REACTIVATE'].includes(action)) {
    return NextResponse.json({ success: false, error: 'Invalid action.' }, { status: 400 });
  }

  const verificationStatus =
    action === 'APPROVE' || action === 'REACTIVATE'
      ? 'APPROVED'
      : action === 'REJECT'
      ? 'REJECTED'
      : 'SUSPENDED';

  const rejectionReason = typeof body?.reason === 'string' ? body.reason.trim() : null;
  if (action === 'REJECT' && !rejectionReason) {
    return NextResponse.json({ success: false, error: 'Rejection reason is required.' }, { status: 400 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const biz = await tx.business.update({
      where: { id: businessId },
      data: {
        verificationStatus,
        rejectionReason: action === 'REJECT' ? rejectionReason : null,
        verifiedByUserId: session.userId
      }
    });

    await tx.auditLog.create({
      data: {
        userId: session.userId,
        action: `RESELLER_${action}`,
        module: 'resellers',
        recordId: businessId,
        details: JSON.stringify({ verificationStatus, rejectionReason })
      }
    });

    return biz;
  });

  return NextResponse.json({ success: true, message: `Reseller ${action.toLowerCase()}d.`, data: updated });
}
