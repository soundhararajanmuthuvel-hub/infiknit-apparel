import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { businessVerificationSchema } from '@infiknit/shared';
import { requirePermission } from '@/lib/auth/server';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requirePermission(req, 'businesses:approve');
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;
    const businessId = params.id;

    const body = await req.json();
    const parsed = businessVerificationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid verification input',
          errors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const { action, rejectionReason } = parsed.data;

    const business = await prisma.business.findUnique({
      where: { id: businessId }
    });

    if (!business) {
      return NextResponse.json(
        { success: false, error: 'Business not found' },
        { status: 404 }
      );
    }

    const newStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    const reason = action === 'REJECT' ? rejectionReason?.trim() : null;

    const [updatedBusiness] = await prisma.$transaction([
      prisma.business.update({
        where: { id: businessId },
        data: {
          verificationStatus: newStatus,
          rejectionReason: reason,
          verifiedAt: new Date(),
          verifiedByUserId: session.userId
        }
      }),
      prisma.auditLog.create({
        data: {
          userId: session.userId,
          action: action === 'APPROVE' ? 'approve' : 'reject',
          module: 'businesses',
          recordId: businessId,
          details: JSON.stringify({
            companyName: business.companyName,
            previousStatus: business.verificationStatus,
            newStatus,
            rejectionReason: reason
          }),
          ipAddress: req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1',
          userAgent: req.headers.get('user-agent') || 'Admin UI'
        }
      })
    ]);

    return NextResponse.json({
      success: true,
      message: `Business registration successfully ${
        action === 'APPROVE' ? 'approved' : 'rejected'
      }.`,
      data: {
        id: updatedBusiness.id,
        companyName: updatedBusiness.companyName,
        verificationStatus: updatedBusiness.verificationStatus,
        rejectionReason: updatedBusiness.rejectionReason,
        verifiedAt: updatedBusiness.verifiedAt
      }
    });
  } catch (error) {
    console.error('Error verifying business:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update business verification status.' },
      { status: 500 }
    );
  }
}
