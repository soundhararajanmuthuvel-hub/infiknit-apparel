import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { getStorageDirectory } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const ALLOWED_EXTENSIONS = ['.pdf', '.ai', '.png', '.jpg', '.jpeg', '.webp'];
const MAX_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

function hasValidMagicBytes(ext: string, buffer: Buffer): boolean {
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
  if (ext === '.webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (ext === '.pdf') {
    return buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (ext === '.ai') {
    const header = buffer.subarray(0, 12).toString('ascii');
    return header.startsWith('%PDF-') || header.startsWith('%!PS-Adobe');
  }
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const files = formData.getAll('files') as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ success: false, error: 'No artwork files provided.' }, { status: 400 });
    }

    if (files.length > 10) {
      return NextResponse.json({ success: false, error: 'Maximum 10 files allowed per enquiry.' }, { status: 400 });
    }

    const targetDir = getStorageDirectory('custom-designs');
    const uploaded = [];

    for (const file of files) {
      if (!(file instanceof File)) continue;

      const ext = path.extname(file.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        return NextResponse.json(
          { success: false, error: `Invalid file type "${file.name}". Allowed: PDF, AI, PNG, JPG, JPEG, WEBP.` },
          { status: 400 }
        );
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      if (buffer.length === 0) {
        return NextResponse.json({ success: false, error: `File "${file.name}" is empty.` }, { status: 400 });
      }
      if (buffer.length > MAX_SIZE_BYTES) {
        return NextResponse.json(
          { success: false, error: `File "${file.name}" exceeds the 25 MB limit.` },
          { status: 400 }
        );
      }
      if (!hasValidMagicBytes(ext, buffer)) {
        return NextResponse.json(
          { success: false, error: `File "${file.name}" content does not match its ${ext} extension.` },
          { status: 400 }
        );
      }

      const sanitized = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const uniqueName = `artwork-${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${sanitized}`;
      const fullPath = path.join(targetDir, uniqueName);
      fs.writeFileSync(fullPath, buffer);

      uploaded.push({
        fileName: file.name,
        storageKey: uniqueName,
        mimeType: file.type || 'application/octet-stream',
        fileSize: buffer.length
      });
    }

    return NextResponse.json({ success: true, data: { files: uploaded } });
  } catch (error: any) {
    console.error('Custom design artwork upload error:', error);
    return NextResponse.json({ success: false, error: error?.message || 'Failed to upload artwork.' }, { status: 500 });
  }
}
