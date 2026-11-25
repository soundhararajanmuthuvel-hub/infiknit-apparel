import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'settings:view');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { searchParams } = new URL(req.url);
  const versionParam = searchParams.get('version');

  try {
    let qrAsset;
    if (versionParam) {
      const v = parseInt(versionParam, 10);
      qrAsset = await prisma.paymentQrAsset.findUnique({
        where: { version: v }
      });
    } else {
      qrAsset = await prisma.paymentQrAsset.findFirst({
        where: { isActive: true },
        orderBy: { version: 'desc' }
      });
    }

    if (!qrAsset || !fs.existsSync(qrAsset.storagePath)) {
      return NextResponse.json(
        { success: false, error: 'QR asset not found.' },
        { status: 404 }
      );
    }

    const fileBuffer = fs.readFileSync(qrAsset.storagePath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': qrAsset.mimeType,
        'Content-Length': fileBuffer.length.toString(),
        'Cache-Control': 'no-store, max-age=0'
      }
    });
  } catch (error: any) {
    console.error('Error serving QR image preview:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error retrieving QR image.' },
      { status: 500 }
    );
  }
}
