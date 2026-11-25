import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'settings:view');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  try {
    const versions = await prisma.paymentQrAsset.findMany({
      orderBy: { version: 'desc' },
      select: {
        id: true,
        version: true,
        originalFilename: true,
        mimeType: true,
        fileSize: true,
        width: true,
        height: true,
        isActive: true,
        createdAt: true
      }
    });

    return NextResponse.json({
      success: true,
      data: versions
    });
  } catch (error: any) {
    console.error('Error fetching QR version history:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error fetching QR version history.' },
      { status: 500 }
    );
  }
}
