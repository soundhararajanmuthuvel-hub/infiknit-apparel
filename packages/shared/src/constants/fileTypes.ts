export const ALLOWED_DOCUMENT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'application/pdf'
] as const;

export const ALLOWED_QR_MIME_TYPES = [
  'image/jpeg',
  'image/png'
] as const;

export const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.pdf'] as const;
export const ALLOWED_QR_EXTENSIONS = ['.jpg', '.jpeg', '.png'] as const;

export const MAGIC_BYTES = {
  JPEG: [0xFF, 0xD8, 0xFF],
  PNG: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A],
  PDF: [0x25, 0x50, 0x44, 0x46] // %PDF
} as const;

export function inspectMagicBytes(buffer: Uint8Array): 'image/jpeg' | 'image/png' | 'application/pdf' | null {
  if (!buffer || buffer.length < 8) return null;

  // Check JPEG
  if (
    buffer[0] === MAGIC_BYTES.JPEG[0] &&
    buffer[1] === MAGIC_BYTES.JPEG[1] &&
    buffer[2] === MAGIC_BYTES.JPEG[2]
  ) {
    return 'image/jpeg';
  }

  // Check PNG
  let isPng = true;
  for (let i = 0; i < MAGIC_BYTES.PNG.length; i++) {
    if (buffer[i] !== MAGIC_BYTES.PNG[i]) {
      isPng = false;
      break;
    }
  }
  if (isPng) return 'image/png';

  // Check PDF
  let isPdf = true;
  for (let i = 0; i < MAGIC_BYTES.PDF.length; i++) {
    if (buffer[i] !== MAGIC_BYTES.PDF[i]) {
      isPdf = false;
      break;
    }
  }
  if (isPdf) return 'application/pdf';

  return null;
}
