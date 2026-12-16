export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const MAX_VIDEO_SIZE_BYTES = 25 * 1024 * 1024; // 25MB
export const MAX_ISSUE_IMAGES = 5;
export const MAX_IMAGE_DIMENSION_PX = 4096;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export const ALLOWED_VIDEO_MIME_TYPES = new Set(['video/mp4', 'video/webm']);

export class UploadValidationError extends Error {
  status = 400;

  constructor(message: string) {
    super(message);
    this.name = 'UploadValidationError';
  }
}

export interface UploadedFileLike {
  size: number;
  mimetype: string;
  buffer: Buffer;
}

function bytesEqual(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

export function sniffImageMimeType(bytes: Uint8Array): string | null {
  if (bytesEqual(bytes, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (bytesEqual(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (
    bytesEqual(bytes, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) ||
    bytesEqual(bytes, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61])
  ) {
    return 'image/gif';
  }
  if (
    bytesEqual(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytesEqual(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return 'image/webp';
  }
  return null;
}

function getJpegDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  let offset = 2;
  while (offset + 9 <= bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = bytes[offset + 1];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    if (offset + 4 > bytes.length) return null;
    const segmentLength = (bytes[offset + 2] << 8) | bytes[offset + 3];
    const isStartOfFrame =
      marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isStartOfFrame) {
      const height = (bytes[offset + 5] << 8) | bytes[offset + 6];
      const width = (bytes[offset + 7] << 8) | bytes[offset + 8];
      return { width, height };
    }
    if (segmentLength < 2) return null;
    offset += 2 + segmentLength;
  }
  return null;
}

function getWebpDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 30) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const fourCc = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);

  if (fourCc === 'VP8X') {
    const width = 1 + bytes[24] + (bytes[25] << 8) + (bytes[26] << 16);
    const height = 1 + bytes[27] + (bytes[28] << 8) + (bytes[29] << 16);
    return { width, height };
  }
  if (fourCc === 'VP8 ') {
    const width = view.getUint16(26, true) & 0x3fff;
    const height = view.getUint16(28, true) & 0x3fff;
    return { width, height };
  }
  if (fourCc === 'VP8L') {
    const b0 = bytes[21];
    const b1 = bytes[22];
    const b2 = bytes[23];
    const b3 = bytes[24];
    const width = 1 + (((b1 & 0x3f) << 8) | b0);
    const height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
    return { width, height };
  }
  return null;
}

export function getImageDimensions(
  bytes: Uint8Array,
): { width: number; height: number } | null {
  try {
    const mime = sniffImageMimeType(bytes);
    if (mime === 'image/png') {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      return { width: view.getUint32(16), height: view.getUint32(20) };
    }
    if (mime === 'image/gif') {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      return { width: view.getUint16(6, true), height: view.getUint16(8, true) };
    }
    if (mime === 'image/jpeg') return getJpegDimensions(bytes);
    if (mime === 'image/webp') return getWebpDimensions(bytes);
    return null;
  } catch {
    return null;
  }
}

export function validateMulterImageFile(
  file: UploadedFileLike | undefined,
  options: { maxSizeBytes?: number; maxDimensionPx?: number; fieldName?: string } = {},
): Buffer {
  const fieldName = options.fieldName ?? 'file';
  const maxSizeBytes = options.maxSizeBytes ?? MAX_IMAGE_SIZE_BYTES;
  const maxDimension = options.maxDimensionPx ?? MAX_IMAGE_DIMENSION_PX;

  if (!file || file.size === 0 || !file.buffer) {
    throw new UploadValidationError(`No ${fieldName} uploaded`);
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
    throw new UploadValidationError(`${fieldName} must be a JPEG, PNG, WebP, or GIF image.`);
  }

  if (file.size > maxSizeBytes) {
    const maxMb = Math.round(maxSizeBytes / (1024 * 1024));
    throw new UploadValidationError(`${fieldName} must be ${maxMb}MB or smaller.`);
  }

  const sniffed = sniffImageMimeType(file.buffer);
  if (!sniffed || !ALLOWED_IMAGE_MIME_TYPES.has(sniffed)) {
    throw new UploadValidationError(
      `${fieldName} is not a valid JPEG, PNG, WebP, or GIF image.`,
    );
  }

  if (file.mimetype && file.mimetype !== sniffed) {
    throw new UploadValidationError(
      `${fieldName} content does not match its declared type (${file.mimetype}).`,
    );
  }

  const dimensions = getImageDimensions(file.buffer);
  if (dimensions) {
    const longestEdge = Math.max(dimensions.width, dimensions.height);
    if (longestEdge > maxDimension) {
      throw new UploadValidationError(
        `${fieldName} dimensions (${dimensions.width}x${dimensions.height}) exceed the ${maxDimension}px limit.`,
      );
    }
  }

  return file.buffer;
}

export function sniffVideoMimeType(bytes: Uint8Array): string | null {
  if (bytesEqual(bytes, [0x66, 0x74, 0x79, 0x70], 4)) return 'video/mp4';
  if (bytesEqual(bytes, [0x1a, 0x45, 0xdf, 0xa3])) return 'video/webm';
  return null;
}

export function validateMulterVideoFile(
  file: UploadedFileLike | undefined,
  options: { maxSizeBytes?: number; fieldName?: string } = {},
): Buffer {
  const fieldName = options.fieldName ?? 'video file';
  const maxSizeBytes = options.maxSizeBytes ?? MAX_VIDEO_SIZE_BYTES;

  if (!file || file.size === 0 || !file.buffer) {
    throw new UploadValidationError(`No ${fieldName} uploaded`);
  }

  if (!ALLOWED_VIDEO_MIME_TYPES.has(file.mimetype)) {
    throw new UploadValidationError(`${fieldName} must be an MP4 or WebM video.`);
  }

  if (file.size > maxSizeBytes) {
    const maxMb = Math.round(maxSizeBytes / (1024 * 1024));
    throw new UploadValidationError(`${fieldName} must be ${maxMb}MB or smaller.`);
  }

  const sniffed = sniffVideoMimeType(file.buffer);
  if (!sniffed || !ALLOWED_VIDEO_MIME_TYPES.has(sniffed)) {
    throw new UploadValidationError(`${fieldName} is not a valid MP4 or WebM video.`);
  }

  if (file.mimetype && file.mimetype !== sniffed) {
    throw new UploadValidationError(
      `${fieldName} content does not match its declared type (${file.mimetype}).`,
    );
  }

  return file.buffer;
}
