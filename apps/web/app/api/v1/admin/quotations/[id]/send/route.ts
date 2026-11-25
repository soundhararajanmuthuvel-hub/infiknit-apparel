import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requirePermission(req, 'quotations:edit');
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;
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

    if (quotation.status !== 'DRAFT') {
      return NextResponse.json(
        { success: false, error: `Only draft quotations can be marked as sent. Current status: ${quotation.status}` },
        { status: 400 }
      );
    }

    const [updated] = await prisma.$transaction([
      prisma.quotation.update({
        where: { id: params.id },
        data: { status: 'SENT' }
      }),
      prisma.auditLog.create({
        data: {
          userId: session.userId,
          action: 'send',
          module: 'quotations',
          recordId: params.id,
          details: JSON.stringify({
            quotationNumber: quotation.quotationNumber,
            companyName: quotation.business.companyName,
            status: 'SENT'
          }),
          ipAddress: req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1',
          userAgent: req.headers.get('user-agent') || 'Admin UI'
        }
      })
    ]);

    return NextResponse.json({
      success: true,
      message: `Quotation ${quotation.quotationNumber} has been sent to ${quotation.business.companyName}.`,
      data: updated
    });
  } catch (error) {
    console.error('Error sending quotation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to send quotation.' },
      { status: 500 }
    );
  }
}
