import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import { prisma } from '@infiknit/database';
import { requireAuth, checkBusinessScope } from '@/lib/auth/server';
import { resolveStoredFilePath } from '@/lib/storage';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { session } = auth;
  const { id } = params;

  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id }
    });

    if (!invoice) {
      return NextResponse.json(
        { success: false, error: 'Invoice not found.' },
        { status: 404 }
      );
    }

    // Anti-IDOR scope check
    const scope = checkBusinessScope(session, invoice.businessId);
    if (!scope.allowed) {
      return NextResponse.json(
        { success: false, error: 'Invoice not found.' },
        { status: 404 }
      );
    }

    let qrAsset = null;
    let resolvedPath = null;

    if (invoice.snapshotQrAssetVersionId) {
      qrAsset = await prisma.paymentQrAsset.findUnique({
        where: { id: invoice.snapshotQrAssetVersionId }
      });
      if (qrAsset) {
        resolvedPath = resolveStoredFilePath('qr', qrAsset.storagePath);
      }
    }

    // Fallback: If snapshot version file is missing from dev build wipe, fallback to active QR asset
    if (!qrAsset || !resolvedPath) {
      qrAsset = await prisma.paymentQrAsset.findFirst({
        where: { isActive: true },
        orderBy: { version: 'desc' }
      });
      if (qrAsset) {
        resolvedPath = resolveStoredFilePath('qr', qrAsset.storagePath);
      }
    }

    if (!qrAsset || !resolvedPath) {
      return NextResponse.json(
        { success: false, error: 'Snapshot QR file missing.' },
        { status: 404 }
      );
    }

    const fileBuffer = fs.readFileSync(resolvedPath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': qrAsset.mimeType,
        'Content-Length': fileBuffer.length.toString(),
        'Cache-Control': 'public, max-age=86400, immutable'
      }
    });
  } catch (error: any) {
    console.error('Error serving invoice snapshot QR:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error serving QR.' },
      { status: 500 }
    );
  }
}
