import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import { savePaymentQrAsset } from '@/lib/storage';

export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'settings:edit');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { session } = auth;

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No QR image file uploaded.' },
        { status: 400 }
      );
    }

    const allowedMimes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowedMimes.includes(file.type)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid file format. UPI QR must be a PNG, JPEG, or WEBP image.'
        },
        { status: 400 }
      );
    }

    // Determine next sequential version
    const latest = await prisma.paymentQrAsset.findFirst({
      orderBy: { version: 'desc' }
    });
    const nextVersion = (latest?.version || 0) + 1;

    // Save and validate dimensions via storage handler
    const stored = await savePaymentQrAsset(file, file.name, nextVersion);

    // Persist asset in database transaction and deactivate earlier versions
    const qrAsset = await prisma.$transaction(async (tx) => {
      await tx.paymentQrAsset.updateMany({
        where: { isActive: true },
        data: { isActive: false }
      });

      const created = await tx.paymentQrAsset.create({
        data: {
          version: nextVersion,
          storagePath: stored.storagePath,
          originalFilename: stored.fileName,
          mimeType: stored.mimeType,
          fileSize: stored.fileSize,
          width: stored.width,
          height: stored.height,
          isActive: true,
          uploadedByUserId: session.userId
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'UPLOAD_PAYMENT_QR',
          module: 'settings',
          recordId: created.id,
          details: JSON.stringify({
            version: nextVersion,
            filename: stored.fileName,
            dimensions: `${stored.width}x${stored.height}`,
            fileSize: stored.fileSize
          })
        }
      });

      return created;
    });

    return NextResponse.json(
      {
        success: true,
        message: `UPI QR Code version ${nextVersion} successfully uploaded and activated.`,
        data: {
          id: qrAsset.id,
          version: qrAsset.version,
          originalFilename: qrAsset.originalFilename,
          width: qrAsset.width,
          height: qrAsset.height,
          fileSize: qrAsset.fileSize,
          isActive: qrAsset.isActive,
          createdAt: qrAsset.createdAt
        }
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error uploading UPI QR:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to process UPI QR image.'
      },
      { status: 400 }
    );
  }
}
