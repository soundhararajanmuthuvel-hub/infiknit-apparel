import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export const ALLOWED_TECHPACK_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/svg+xml',
  'application/illustrator',
  'application/postscript',
  'application/octet-stream'
];

export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export interface StoredFileResult {
  fileName: string;
  storagePath: string;
  mimeType: string;
  fileSize: number;
  magicBytes: string;
}

export async function saveTechPackFile(
  file: File | Blob,
  originalFilename: string
): Promise<StoredFileResult> {
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new Error('File size exceeds the 25MB maximum limit.');
  }

  // Extract first 4 bytes as hex for magic bytes detection
  const magicBytes = buffer.slice(0, 4).toString('hex').toUpperCase();

  const sanitized = originalFilename.replace(/[^a-zA-Z0-9.-]/g, '_');
  const uniqueName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${sanitized}`;
  const targetDir = path.resolve(process.cwd(), 'storage/infiknit_uploads/techpacks');

  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const fullPath = path.join(targetDir, uniqueName);
  fs.writeFileSync(fullPath, buffer);

  return {
    fileName: originalFilename,
    storagePath: fullPath,
    mimeType: file.type || 'application/octet-stream',
    fileSize: buffer.length,
    magicBytes
  };
}
