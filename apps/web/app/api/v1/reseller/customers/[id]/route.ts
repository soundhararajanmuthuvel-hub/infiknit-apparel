import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

const updateCustomerSchema = z.object({
  customerName: z.string().trim().min(2).max(120).optional(),
  businessName: z.string().trim().max(150).nullable().optional(),
  contactPerson: z.string().trim().max(120).nullable().optional(),
  email: z.string().trim().email().max(255).optional(),
  phone: z.string().trim().regex(/^[+]?[0-9\s-]{8,16}$/).optional(),
  billingAddress: z.string().trim().max(500).nullable().optional(),
  deliveryAddress: z.string().trim().max(500).nullable().optional(),
  gstNumber: z.string().trim().max(20).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional()
});

async function requireApprovedReseller(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return { errorResponse: auth.errorResponse };
  const { session } = auth;
  if (!session.businessId) {
    return {
      errorResponse: NextResponse.json({ success: false, error: 'Reseller business not found.' }, { status: 403 })
    };
  }
  const business = await prisma.business.findUnique({
    where: { id: session.businessId },
    select: { id: true, verificationStatus: true }
  });
  if (!business || business.verificationStatus !== 'APPROVED') {
    return {
      errorResponse: NextResponse.json(
        { success: false, error: 'Reseller account is not approved.' },
        { status: 403 }
      )
    };
  }
  return { session, resellerBusinessId: business.id };
}

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const gate = await requireApprovedReseller(req);
  if ('errorResponse' in gate) return gate.errorResponse;

  const customer = await prisma.resellerCustomer.findFirst({
    where: { id: params.id, resellerBusinessId: gate.resellerBusinessId },
    include: {
      quotations: { orderBy: { createdAt: 'desc' } }
    }
  });

  if (!customer) {
    return NextResponse.json({ success: false, error: 'Customer not found.' }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: customer });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const gate = await requireApprovedReseller(req);
  if ('errorResponse' in gate) return gate.errorResponse;

  try {
    const existing = await prisma.resellerCustomer.findFirst({
      where: { id: params.id, resellerBusinessId: gate.resellerBusinessId }
    });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Customer not found.' }, { status: 404 });
    }

    const body = await req.json();
    const parsed = updateCustomerSchema.safeParse(body);
    if (!parsed.success) {
      const first = Object.values(parsed.error.flatten().fieldErrors).flat()[0] as string;
      return NextResponse.json(
        { success: false, error: first || 'Validation failed' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = await prisma.$transaction(async (tx) => {
      const c = await tx.resellerCustomer.update({
        where: { id: existing.id },
        data: {
          ...(d.customerName !== undefined ? { customerName: d.customerName } : {}),
          ...(d.businessName !== undefined ? { businessName: d.businessName } : {}),
          ...(d.contactPerson !== undefined ? { contactPerson: d.contactPerson } : {}),
          ...(d.email !== undefined ? { email: d.email.toLowerCase() } : {}),
          ...(d.phone !== undefined ? { phone: d.phone } : {}),
          ...(d.billingAddress !== undefined ? { billingAddress: d.billingAddress } : {}),
          ...(d.deliveryAddress !== undefined ? { deliveryAddress: d.deliveryAddress } : {}),
          ...(d.gstNumber !== undefined ? { gstNumber: d.gstNumber } : {}),
          ...(d.notes !== undefined ? { notes: d.notes } : {})
        }
      });

      await tx.auditLog.create({
        data: {
          userId: gate.session.userId,
          action: 'UPDATE_RESELLER_CUSTOMER',
          module: 'reseller',
          recordId: c.id,
          details: JSON.stringify({ customerName: c.customerName })
        }
      });

      return c;
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('PATCH /api/v1/reseller/customers/[id] error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update customer.' }, { status: 500 });
  }
}
