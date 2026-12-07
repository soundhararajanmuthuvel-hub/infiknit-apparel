import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getStorageDirectory } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  { params }: { params: { filename: string } }
) {
  try {
    const safeName = path.basename(params.filename);
    if (!safeName || safeName !== params.filename || safeName.includes('..')) {
      return NextResponse.json({ error: 'Invalid filename' }, { status: 400 });
    }

    const storagePath = path.join(getStorageDirectory('products'), safeName);
    const legacyPath = path.join(process.cwd(), 'public', 'uploads', 'products', safeName);
    const filePath = fs.existsSync(storagePath)
      ? storagePath
      : fs.existsSync(legacyPath)
      ? legacyPath
      : null;

    if (!filePath) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    const buffer = fs.readFileSync(filePath);
    const ext = path.extname(safeName).toLowerCase();
    const contentType =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable'
      }
    });
  } catch (error) {
    console.error('Error serving product image:', error);
    return NextResponse.json({ error: 'Failed to load image' }, { status: 500 });
  }
}
