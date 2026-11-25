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
    const payment = await prisma.payment.findUnique({
      where: { id }
    });

    if (!payment) {
      return NextResponse.json(
        { success: false, error: 'Payment record not found.' },
        { status: 404 }
      );
    }

    const scope = checkBusinessScope(session, payment.businessId);
    if (!scope.allowed) {
      return NextResponse.json(
        { success: false, error: 'Payment record not found.' },
        { status: 404 }
      );
    }

    const resolvedPath = resolveStoredFilePath('receipts', payment.screenshotPath);
    if (!resolvedPath) {
      return NextResponse.json(
        { success: false, error: 'Receipt file not found on disk.' },
        { status: 404 }
      );
    }

    const fileBuffer = fs.readFileSync(resolvedPath);
    const isPng = resolvedPath.toLowerCase().endsWith('.png');

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': isPng ? 'image/png' : 'image/jpeg',
        'Content-Length': fileBuffer.length.toString(),
        'Cache-Control': 'private, max-age=3600'
      }
    });
  } catch (error: any) {
    console.error('Error streaming payment receipt:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error streaming receipt.' },
      { status: 500 }
    );
  }
}
