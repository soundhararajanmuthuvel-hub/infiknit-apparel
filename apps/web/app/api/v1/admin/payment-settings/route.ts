import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import { paymentSettingsSchema } from '@infiknit/shared';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'settings:view');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  try {
    const settings = await prisma.websiteSetting.findMany({
      where: {
        key: {
          in: [
            'PAYEE_NAME',
            'UPI_ID',
            'PAYMENT_INSTRUCTIONS',
            'ADVANCE_PERCENTAGE',
            'BALANCE_PERCENTAGE'
          ]
        }
      }
    });

    const settingsMap: Record<string, string> = {};
    for (const s of settings) {
      settingsMap[s.key] = s.value;
    }

    // Fetch active QR asset
    const activeQr = await prisma.paymentQrAsset.findFirst({
      where: { isActive: true },
      orderBy: { version: 'desc' }
    });

    const payeeName = settingsMap['PAYEE_NAME'] || '';
    const upiId = settingsMap['UPI_ID'] || '';
    const paymentInstructions =
      settingsMap['PAYMENT_INSTRUCTIONS'] ||
      'Please scan the UPI QR code on your invoice to make advance and balance milestone payments.';
    const advancePercentage = parseInt(settingsMap['ADVANCE_PERCENTAGE'] || '50', 10);
    const balancePercentage = parseInt(settingsMap['BALANCE_PERCENTAGE'] || '50', 10);

    const isQrMissing = !activeQr;
    const isPayeeMissing = !payeeName.trim();
    const isUpiMissing = !upiId.trim();
    const isConfigured = !isQrMissing && !isPayeeMissing && !isUpiMissing;

    return NextResponse.json({
      success: true,
      data: {
        payeeName,
        upiId,
        paymentInstructions,
        advancePercentage,
        balancePercentage,
        activeQr: activeQr
          ? {
              id: activeQr.id,
              version: activeQr.version,
              originalFilename: activeQr.originalFilename,
              width: activeQr.width,
              height: activeQr.height,
              fileSize: activeQr.fileSize,
              createdAt: activeQr.createdAt
            }
          : null,
        status: {
          isConfigured,
          isQrMissing,
          isPayeeMissing,
          isUpiMissing,
          warningMessage: !isConfigured
            ? 'UPI payment configuration is incomplete. Invoices cannot be issued until a valid UPI QR code, payee name, and UPI ID are set.'
            : null
        }
      }
    });
  } catch (error: any) {
    console.error('Error fetching payment settings:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error fetching payment settings.' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  const auth = await requirePermission(req, 'settings:edit');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { session } = auth;

  try {
    const body = await req.json();
    const parsed = paymentSettingsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.errors[0]?.message || 'Invalid payment settings data.'
        },
        { status: 400 }
      );
    }

    const { payeeName, upiId, paymentInstructions, advancePercentage, balancePercentage } =
      parsed.data;

    await prisma.$transaction(async (tx) => {
      const updates = [
        { key: 'PAYEE_NAME', value: payeeName },
        { key: 'UPI_ID', value: upiId },
        { key: 'PAYMENT_INSTRUCTIONS', value: paymentInstructions },
        { key: 'ADVANCE_PERCENTAGE', value: advancePercentage.toString() },
        { key: 'BALANCE_PERCENTAGE', value: balancePercentage.toString() }
      ];

      for (const item of updates) {
        await tx.websiteSetting.upsert({
          where: { key: item.key },
          update: { value: item.value, updatedAt: new Date() },
          create: { key: item.key, value: item.value }
        });
      }

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'UPDATE_PAYMENT_SETTINGS',
          module: 'settings',
          details: JSON.stringify({
            payeeName,
            upiId,
            advancePercentage,
            balancePercentage
          })
        }
      });
    });

    return NextResponse.json({
      success: true,
      message: 'Payment settings successfully updated.'
    });
  } catch (error: any) {
    console.error('Error updating payment settings:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error updating payment settings.' },
      { status: 500 }
    );
  }
}
