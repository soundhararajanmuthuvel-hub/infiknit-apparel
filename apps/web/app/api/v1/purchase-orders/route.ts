import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { prisma } from '@infiknit/database';
import { getSession } from '@/lib/auth/server';
import { getStorageDirectory } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

function hasValidMagicBytes(ext: string, buffer: Buffer): boolean {
  if (ext === '.pdf') return buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  if (ext === '.png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  return false;
}

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Authentication required.' }, { status: 401 });
  }
  if (!session.businessId) {
    return NextResponse.json({ success: false, error: 'Business account required.' }, { status: 403 });
  }

  const pos = await prisma.purchaseOrder.findMany({
    where: { businessId: session.businessId },
    include: {
      quotation: { select: { id: true, quotationNumber: true, grandTotal: true, status: true } }
    },
    orderBy: { createdAt: 'desc' }
  });

  return NextResponse.json({ success: true, data: pos });
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Authentication required.' }, { status: 401 });
  }
  if (!session.businessId) {
    return NextResponse.json({ success: false, error: 'Business account required.' }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const poNumber = String(formData.get('poNumber') || '').trim();
    const poDateRaw = String(formData.get('poDate') || '').trim();
    const quotationId = String(formData.get('quotationId') || '').trim();
    const file = formData.get('file') as File | null;

    if (!poNumber || !poDateRaw || !quotationId || !file) {
      return NextResponse.json(
        { success: false, error: 'poNumber, poDate, quotationId, and file are required.' },
        { status: 400 }
      );
    }

    const poDate = new Date(poDateRaw);
    if (Number.isNaN(poDate.getTime())) {
      return NextResponse.json({ success: false, error: 'Invalid poDate.' }, { status: 400 });
    }

    // Verify quotation belongs to this business and is approved/accepted
    const quotation = await prisma.quotation.findFirst({
      where: { id: quotationId, businessId: session.businessId }
    });
    if (!quotation) {
      return NextResponse.json({ success: false, error: 'Quotation not found.' }, { status: 404 });
    }
    if (!['ACCEPTED', 'APPROVED'].includes(quotation.status)) {
      return NextResponse.json(
        { success: false, error: 'Purchase Order can only be uploaded against an approved/accepted quotation.' },
        { status: 409 }
      );
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return NextResponse.json(
        { success: false, error: `Invalid file type "${file.name}". Allowed: PDF, PNG, JPG, JPEG.` },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length === 0) {
      return NextResponse.json({ success: false, error: 'Uploaded file is empty.' }, { status: 400 });
    }
    if (buffer.length > MAX_SIZE_BYTES) {
      return NextResponse.json({ success: false, error: 'File exceeds the 10 MB limit.' }, { status: 400 });
    }
    if (!hasValidMagicBytes(ext, buffer)) {
      return NextResponse.json(
        { success: false, error: `File "${file.name}" content does not match its ${ext} extension.` },
        { status: 400 }
      );
    }

    const targetDir = getStorageDirectory('purchase-orders');
    const sanitized = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const uniqueName = `po-${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${sanitized}`;
    const fullPath = path.join(targetDir, uniqueName);
    fs.writeFileSync(fullPath, buffer);

    let po;
    try {
      po = await prisma.purchaseOrder.create({
        data: {
          poNumber,
          poDate,
          businessId: session.businessId,
          quotationId: quotation.id,
          submittedByUserId: session.userId,
          fileStorageKey: uniqueName,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileSize: buffer.length,
          status: 'SUBMITTED'
        }
      });
    } catch (dbErr) {
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
      throw dbErr;
    }

    return NextResponse.json(
      { success: true, message: 'Purchase Order uploaded and awaiting admin review.', data: po },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('PO upload error:', error);
    return NextResponse.json({ success: false, error: error?.message || 'Failed to upload Purchase Order.' }, { status: 500 });
  }
}
