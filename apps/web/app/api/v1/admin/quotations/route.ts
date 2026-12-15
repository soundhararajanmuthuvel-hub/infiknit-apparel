import { NextRequest, NextResponse } from 'next/server';
import Decimal from 'decimal.js';
import { prisma } from '@infiknit/database';
import { quotationCreateSchema } from '@infiknit/shared';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'quotations:view');
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const businessId = searchParams.get('businessId');
    const search = searchParams.get('search')?.trim();
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status && status !== 'ALL') {
      where.status = status;
    }
    if (businessId) {
      where.businessId = businessId;
    }
    if (search) {
      where.OR = [
        { quotationNumber: { contains: search } },
        { business: { companyName: { contains: search } } }
      ];
    }

    const [total, quotations] = await Promise.all([
      prisma.quotation.count({ where }),
      prisma.quotation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          business: {
            select: {
              id: true,
              companyName: true,
              city: true,
              state: true,
              gstin: true
            }
          },
          designSubmission: {
            select: {
              id: true,
              garmentType: true,
              orderType: true,
              totalQuantity: true
            }
          },
          items: true
        }
      })
    ]);

    return NextResponse.json({
      success: true,
      data: {
        quotations,
        pagination: {
          total,
          page,
          pageSize: limit,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching admin quotations:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve quotations.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'quotations:create');
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;
    const body = await req.json();
    const parsed = quotationCreateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid quotation payload',
          errors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Verify business exists
    const business = await prisma.business.findUnique({
      where: { id: data.businessId }
    });

    if (!business) {
      return NextResponse.json(
        { success: false, error: 'Target business not found.' },
        { status: 404 }
      );
    }

    // Calculate line items and totals using Decimal.js for exact rounding
    let subtotal = new Decimal(0);
    const itemRecords = data.items.map((item) => {
      const qty = new Decimal(item.quantity);
      const unit = new Decimal(item.unitPrice);
      const total = qty.times(unit).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
      subtotal = subtotal.plus(total);
      return {
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: total.toNumber(),
        notes: item.notes
      };
    });

    const shipping = new Decimal(data.shippingFee || 0);
    const sampling = new Decimal(data.samplingFee || 0);
    const setup = new Decimal(data.setupFee || 0);
    const fees = shipping.plus(sampling).plus(setup);

    const taxableAmount = subtotal.plus(fees);
    const taxRate = new Decimal(data.taxRatePercent || 5);
    const taxTotal = taxableAmount
      .times(taxRate)
      .dividedBy(100)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

    const grandTotal = taxableAmount.plus(taxTotal).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

    // Generate unique sequential quotation number with concurrency-safe P2002 retry
    const year = new Date().getFullYear();
    const prefix = `QT-${year}-`;
    let quotationNumber = '';
    let quotation: any = null;

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        quotation = await prisma.$transaction(async (tx) => {
          const latest = await tx.quotation.findFirst({
            where: { quotationNumber: { startsWith: prefix } },
            orderBy: { quotationNumber: 'desc' },
            select: { quotationNumber: true }
          });
          const lastSeq = latest
            ? parseInt(latest.quotationNumber.slice(prefix.length), 10) || 0
            : 0;
          quotationNumber = `${prefix}${String(lastSeq + 1 + attempt).padStart(4, '0')}`;

          const created = await tx.quotation.create({
            data: {
              quotationNumber,
          businessId: data.businessId,
          designSubmissionId: data.designSubmissionId || null,
          subtotal: subtotal.toNumber(),
          taxRatePercent: taxRate.toNumber(),
          taxTotal: taxTotal.toNumber(),
          shippingFee: shipping.toNumber(),
          samplingFee: sampling.toNumber(),
          setupFee: setup.toNumber(),
          grandTotal: grandTotal.toNumber(),
          validUntil: new Date(data.validUntil),
          status: 'DRAFT',
          notes: data.notes,
          items: {
            create: itemRecords
          }
        },
        include: {
          items: true,
          business: true
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'create',
          module: 'quotations',
          recordId: created.id,
          details: JSON.stringify({
            quotationNumber,
            companyName: business.companyName,
            grandTotal: grandTotal.toNumber(),
            itemCount: itemRecords.length
          }),
          ipAddress: req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1',
          userAgent: req.headers.get('user-agent') || 'Admin UI'
        }
      });

          return created;
        });
        break;
      } catch (err: any) {
        if (err?.code === 'P2002' && attempt < 4) {
          continue;
        }
        throw err;
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: `Quotation ${quotationNumber} successfully generated.`,
        data: quotation
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating quotation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create quotation.' },
      { status: 500 }
    );
  }
}
