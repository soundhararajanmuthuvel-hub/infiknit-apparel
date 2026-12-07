import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'designs:view');
    if ('errorResponse' in auth) return auth.errorResponse;

    const submissions = await prisma.designSubmission.findMany({
      include: {
        business: { select: { id: true, companyName: true } },
        artworkFiles: true,
        proofs: { orderBy: { createdAt: 'desc' } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ success: true, data: { submissions } });
  } catch (error) {
    console.error('Custom designs GET error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load custom designs.' }, { status: 500 });
  }
}
