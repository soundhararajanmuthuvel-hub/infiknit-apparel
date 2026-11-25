import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { quotationDecisionSchema } from '@infiknit/shared';
import { requireAuth, checkBusinessScope } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;
    const body = await req.json();

    const parsed = quotationDecisionSchema.safeParse({
      ...body,
      quotationId: params.id
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid quotation decision input',
          errors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const { decision, rejectionReason } = parsed.data;

    const quotation = await prisma.quotation.findUnique({
      where: { id: params.id },
      include: { business: true }
    });

    if (!quotation) {
      return NextResponse.json(
        { success: false, error: 'Quotation not found.' },
        { status: 404 }
      );
    }

    // Anti-IDOR check
    const scope = checkBusinessScope(session, quotation.businessId);
    if (!scope.allowed) {
      return scope.errorResponse!;
    }

    // Expiry check
    if (new Date(quotation.validUntil).getTime() < Date.now()) {
      await prisma.quotation.update({
        where: { id: params.id },
        data: { status: 'EXPIRED' }
      });
      return NextResponse.json(
        {
          success: false,
          error: 'This quotation has expired and can no longer be accepted. Please request a new quote.'
        },
        { status: 400 }
      );
    }

    if (quotation.status !== 'SENT') {
      return NextResponse.json(
        {
          success: false,
          error: `This quotation cannot be updated because its current status is ${quotation.status}.`
        },
        { status: 400 }
      );
    }

    const newStatus = decision === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED';

    const [updated] = await prisma.$transaction([
      prisma.quotation.update({
        where: { id: params.id },
        data: {
          status: newStatus,
          acceptedAt: decision === 'ACCEPT' ? new Date() : null,
          rejectionReason: decision === 'REJECT' ? rejectionReason?.trim() : null
        }
      }),
      prisma.auditLog.create({
        data: {
          userId: session.userId,
          action: decision === 'ACCEPT' ? 'accept' : 'reject',
          module: 'quotations',
          recordId: params.id,
          details: JSON.stringify({
            quotationNumber: quotation.quotationNumber,
            companyName: quotation.business.companyName,
            decision,
            rejectionReason: rejectionReason || null
          }),
          ipAddress: req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1',
          userAgent: req.headers.get('user-agent') || 'Client Portal'
        }
      })
    ]);

    return NextResponse.json({
      success: true,
      message: `Quotation ${quotation.quotationNumber} has been ${decision === 'ACCEPT' ? 'accepted' : 'rejected'}.`,
      data: updated
    });
  } catch (error) {
    console.error('Error recording quotation decision:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to record decision.' },
      { status: 500 }
    );
  }
}
