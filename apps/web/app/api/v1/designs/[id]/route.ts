import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireAuth, checkBusinessScope } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;
    const submission = await prisma.designSubmission.findUnique({
      where: { id: params.id },
      include: {
        business: true,
        artworkFiles: true,
        proofs: {
          include: {
            revisions: { orderBy: { version: 'desc' } }
          }
        },
        quotations: {
          include: {
            items: true
          }
        }
      }
    });

    if (!submission) {
      return NextResponse.json(
        { success: false, error: 'Design submission not found.' },
        { status: 404 }
      );
    }

    // Anti-IDOR Enforcement: customer accounts can only view their own submissions
    const scope = checkBusinessScope(session, submission.businessId);
    if (!scope.allowed) {
      return scope.errorResponse!;
    }

    return NextResponse.json({
      success: true,
      data: submission
    });
  } catch (error) {
    console.error('Error fetching design submission detail:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve design submission.' },
      { status: 500 }
    );
  }
}
