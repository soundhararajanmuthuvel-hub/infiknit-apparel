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

export function getStorageDirectory(subfolder: string): string {
  if (process.env.STORAGE_DIR) {
    const dir = path.join(process.env.STORAGE_DIR, subfolder);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  let baseDir = process.cwd();
  if (baseDir.includes('.next') || baseDir.includes('standalone')) {
    let curr = baseDir;
    while (curr && curr !== path.dirname(curr)) {
      if (fs.existsSync(path.join(curr, 'package.json'))) {
        try {
          const pkg = JSON.parse(fs.readFileSync(path.join(curr, 'package.json'), 'utf-8'));
          if (pkg.name === 'infiknit-apparel') {
            baseDir = curr;
            break;
          }
        } catch {}
      }
      curr = path.dirname(curr);
    }
  }

  const dir = path.resolve(baseDir, 'storage/infiknit_uploads', subfolder);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function resolveStoredFilePath(subfolder: string, storedPath: string): string | null {
  if (storedPath && fs.existsSync(storedPath)) return storedPath;
  if (!storedPath) return null;
  const filename = path.basename(storedPath);
  const fallback = path.join(getStorageDirectory(subfolder), filename);
  if (fs.existsSync(fallback)) return fallback;
  return null;
}
export const MAX_QR_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_RECEIPT_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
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

  const magicBytes = buffer.slice(0, 4).toString('hex').toUpperCase();
  const sanitized = originalFilename.replace(/[^a-zA-Z0-9.-]/g, '_');
  const uniqueName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${sanitized}`;
  const targetDir = getStorageDirectory('techpacks');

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

export function extractImageDimensions(buffer: Buffer): { width: number; height: number } {
  if (
    buffer.length >= 24 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x4e &&
    buffer[2] === 0x47 &&
    buffer[3] === 0x0d
  ) {
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    return { width, height };
  }

  if (buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset < buffer.length - 8) {
      if (buffer[offset] !== 0xff) {
        offset++;
        continue;
      }
      const marker = buffer[offset + 1];
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        const height = buffer.readUInt16BE(offset + 5);
        const width = buffer.readUInt16BE(offset + 7);
        return { width, height };
      }
      const length = buffer.readUInt16BE(offset + 2);
      offset += 2 + length;
    }
  }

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

  const ratio = width / height;
  if (ratio < 0.9 || ratio > 1.1) {
    throw new Error(
      `UPI QR image must be approximately square (1:1 aspect ratio). Current ratio is ${ratio.toFixed(2)}.`
    );
  }

  const ext = path.extname(originalFilename) || '.png';
  const uniqueName = `qr-v${version}-${Date.now()}${ext}`;
  const targetDir = getStorageDirectory('qr');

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

export async function savePaymentReceiptScreenshot(
  file: File | Blob,
  originalFilename: string
): Promise<StoredFileResult> {
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  if (buffer.length > MAX_RECEIPT_FILE_SIZE_BYTES) {
    throw new Error('Payment receipt file size exceeds the 10MB limit.');
  }

  const magicBytes = buffer.slice(0, 4).toString('hex').toUpperCase();
  const sanitized = originalFilename.replace(/[^a-zA-Z0-9.-]/g, '_');
  const uniqueName = `receipt-${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${sanitized}`;
  const targetDir = getStorageDirectory('receipts');

  const fullPath = path.join(targetDir, uniqueName);
  fs.writeFileSync(fullPath, buffer);

  return {
    fileName: originalFilename,
    storagePath: fullPath,
    mimeType: file.type || 'image/jpeg',
    fileSize: buffer.length,
    magicBytes
  };
}

export const ALLOWED_PRODUCT_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp'
];

export const MAX_PRODUCT_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function saveProductImage(
  file: File | Blob,
  originalFilename: string
): Promise<{ url: string; fileName: string; mimeType: string; fileSize: number }> {
  if (file.type && !ALLOWED_PRODUCT_IMAGE_MIME_TYPES.includes(file.type.toLowerCase())) {
    throw new Error('Invalid image type. Only JPG, JPEG, PNG, and WebP are allowed.');
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  if (buffer.length === 0) {
    throw new Error('Uploaded image file is empty.');
  }

  if (buffer.length > MAX_PRODUCT_IMAGE_SIZE_BYTES) {
    throw new Error('Product image file size exceeds the 10MB limit.');
  }

  const headerHex = buffer.slice(0, 4).toString('hex').toUpperCase();
  const isJpeg = headerHex.startsWith('FFD8FF');
  const isPng = headerHex === '89504E47';
  const isWebp = headerHex === '52494646' && buffer.slice(8, 12).toString('ascii') === 'WEBP';

  if (!isJpeg && !isPng && !isWebp) {
    throw new Error('Invalid image file signature. Only valid JPG, PNG, and WebP files are allowed.');
  }

  const ext = isPng ? '.png' : isWebp ? '.webp' : '.jpg';
  const uniqueName = `prod-${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;

  const targetDir = getStorageDirectory('products');
  const fullPath = path.join(targetDir, uniqueName);
  fs.writeFileSync(fullPath, buffer);

  return {
    url: `/api/v1/products/images/${uniqueName}`,
    fileName: originalFilename,
    mimeType: file.type || (isPng ? 'image/png' : isWebp ? 'image/webp' : 'image/jpeg'),
    fileSize: buffer.length
  };
}

/**
 * Safely deletes a stored product image file if the URL points to
 * /api/v1/products/images/<filename>. Rejects traversal attempts.
 */
export function deleteProductImageFile(imageUrl: string): boolean {
  const prefix = '/api/v1/products/images/';
  if (!imageUrl || !imageUrl.startsWith(prefix)) {
    return false;
  }
  const rawName = imageUrl.slice(prefix.length);
  const safeName = path.basename(rawName);
  if (!safeName || safeName !== rawName || safeName.includes('..')) {
    return false;
  }
  const fullPath = path.join(getStorageDirectory('products'), safeName);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
    return true;
  }
  return false;
}
