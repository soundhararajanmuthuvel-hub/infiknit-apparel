import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { prisma } from '@infiknit/database';
import { getSession } from '@/lib/auth/server';
import { hasPermission } from '@infiknit/shared';
import { getStorageDirectory } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession(req);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Authentication required.' }, { status: 401 });
  }

  const po = await prisma.purchaseOrder.findUnique({
    where: { id: params.id }
  });

  if (!po) {
    return NextResponse.json({ success: false, error: 'Purchase Order not found.' }, { status: 404 });
  }

  const isAdmin = session.role === 'SUPER_ADMIN' || hasPermission(session.permissions || [], 'orders:view');
  const isOwner = Boolean(session.businessId && session.businessId === po.businessId);

  if (!isAdmin && !isOwner) {
    return NextResponse.json({ success: false, error: 'Purchase Order not found.' }, { status: 404 });
  }

  const filePath = path.join(getStorageDirectory('purchase-orders'), path.basename(po.fileStorageKey));
  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ success: false, error: 'PO file not found on storage.' }, { status: 404 });
  }

  const buffer = fs.readFileSync(filePath);
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': po.mimeType || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${po.fileName}"`
    }
  });
}
