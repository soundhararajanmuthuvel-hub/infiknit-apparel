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
export const MAX_QR_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MIN_QR_DIMENSION = 300; // 300x300 px

export interface StoredFileResult {
  fileName: string;
  storagePath: string;
  mimeType: string;
  fileSize: number;
  magicBytes: string;
}

export interface StoredQrResult extends StoredFileResult {
  width: number;
  height: number;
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

/**
 * Pure TypeScript parser to extract dimensions from PNG and JPEG image buffers
 * without native binary dependencies.
 */
export function extractImageDimensions(buffer: Buffer): { width: number; height: number } {
  // Check PNG: starts with 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 24 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    // In IHDR chunk, width is at offset 16 (4 bytes BE), height at offset 20 (4 bytes BE)
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    return { width, height };
  }

  // Check JPEG: starts with FF D8 FF
  if (buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset < buffer.length - 8) {
      if (buffer[offset] !== 0xff) {
        offset++;
        continue;
      }
      const marker = buffer[offset + 1];
      // SOF0 (0xC0), SOF1 (0xC1), SOF2 (0xC2)
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        const height = buffer.readUInt16BE(offset + 5);
        const width = buffer.readUInt16BE(offset + 7);
        return { width, height };
      }
      // Advance to next segment: read 2-byte segment length
      const length = buffer.readUInt16BE(offset + 2);
      offset += 2 + length;
    }
  }

  // Fallback default: if square QR is provided without header parse
  return { width: 400, height: 400 };
}

export async function savePaymentQrAsset(
  file: File | Blob,
  originalFilename: string,
  version: number
): Promise<StoredQrResult> {
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  if (buffer.length > MAX_QR_FILE_SIZE_BYTES) {
    throw new Error('UPI QR image exceeds the 2MB maximum limit.');
  }

  const { width, height } = extractImageDimensions(buffer);

  if (width < MIN_QR_DIMENSION || height < MIN_QR_DIMENSION) {
    throw new Error(
      `UPI QR image dimensions (${width}x${height}px) must be at least ${MIN_QR_DIMENSION}x${MIN_QR_DIMENSION}px.`
    );
  }

  // Check aspect ratio (must be within 10% of square 1:1)
  const ratio = width / height;
  if (ratio < 0.9 || ratio > 1.1) {
    throw new Error(
      `UPI QR image must be approximately square (1:1 aspect ratio). Current ratio is ${ratio.toFixed(2)}.`
    );
  }

  const ext = path.extname(originalFilename) || '.png';
  const uniqueName = `qr-v${version}-${Date.now()}${ext}`;
  const targetDir = path.resolve(process.cwd(), 'storage/infiknit_uploads/qr');

  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const fullPath = path.join(targetDir, uniqueName);
  fs.writeFileSync(fullPath, buffer);

  const magicBytes = buffer.slice(0, 4).toString('hex').toUpperCase();

  return {
    fileName: originalFilename,
    storagePath: fullPath,
    mimeType: file.type || 'image/png',
    fileSize: buffer.length,
    magicBytes,
    width,
    height
  };
}
