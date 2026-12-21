import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

const createCustomerSchema = z.object({
  customerName: z.string().trim().min(2, 'Customer name is required').max(120),
  businessName: z.string().trim().max(150).optional(),
  contactPerson: z.string().trim().max(120).optional(),
  email: z.string().trim().email('Valid email is required').max(255),
  phone: z.string().trim().regex(/^[+]?[0-9\s-]{8,16}$/, 'Valid phone number is required'),
  billingAddress: z.string().trim().max(500).optional(),
  deliveryAddress: z.string().trim().max(500).optional(),
  gstNumber: z.string().trim().max(20).optional(),
  notes: z.string().trim().max(1000).optional()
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

export async function GET(req: NextRequest) {
  const gate = await requireApprovedReseller(req);
  if ('errorResponse' in gate) return gate.errorResponse;

  const search = req.nextUrl.searchParams.get('search')?.trim() || '';
  const where: any = { resellerBusinessId: gate.resellerBusinessId };
  if (search) {
    where.OR = [
      { customerName: { contains: search } },
      { businessName: { contains: search } },
      { email: { contains: search } },
      { phone: { contains: search } }
    ];
  }

  const customers = await prisma.resellerCustomer.findMany({
    where,
    orderBy: { createdAt: 'desc' }
  });

  return NextResponse.json({ success: true, data: customers });
}

export async function POST(req: NextRequest) {
  const gate = await requireApprovedReseller(req);
  if ('errorResponse' in gate) return gate.errorResponse;

  try {
    const body = await req.json();
    const parsed = createCustomerSchema.safeParse(body);
    if (!parsed.success) {
      const first = Object.values(parsed.error.flatten().fieldErrors).flat()[0] as string;
      return NextResponse.json(
        { success: false, error: first || 'Validation failed', errors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const duplicate = await prisma.resellerCustomer.findFirst({
      where: {
        resellerBusinessId: gate.resellerBusinessId,
        OR: [{ email: d.email.toLowerCase() }, { phone: d.phone }]
      },
      select: { id: true }
    });

    if (duplicate) {
      return NextResponse.json(
        { success: false, error: 'A customer with this email or phone already exists in your account.' },
        { status: 409 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const c = await tx.resellerCustomer.create({
        data: {
          resellerBusinessId: gate.resellerBusinessId,
          customerName: d.customerName,
          businessName: d.businessName || null,
          contactPerson: d.contactPerson || null,
          email: d.email.toLowerCase(),
          phone: d.phone,
          billingAddress: d.billingAddress || null,
          deliveryAddress: d.deliveryAddress || null,
          gstNumber: d.gstNumber || null,
          notes: d.notes || null
        }
      });

      await tx.auditLog.create({
        data: {
          userId: gate.session.userId,
          action: 'CREATE_RESELLER_CUSTOMER',
          module: 'reseller',
          recordId: c.id,
          details: JSON.stringify({ customerName: c.customerName, email: c.email })
        }
      });

      return c;
    });

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    console.error('POST /api/v1/reseller/customers error:', error);
    return NextResponse.json({ success: false, error: 'Failed to create customer.' }, { status: 500 });
  }
}
