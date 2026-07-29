/**
 * Server-side upload validation for user-supplied images.
 *
 * Validation happens in two layers:
 *  1. Metadata checks on the uploaded `File` (non-empty, declared MIME type,
 *     size, file count).
 *  2. Content checks on the actual bytes: magic-byte ("file signature")
 *     sniffing to prevent MIME-type spoofing, plus image dimension bounds.
 *
 * `validateImageUpload()` runs the full pipeline and returns the verified
 * bytes, ready to hand to the storage adapter.
 */

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const MAX_ISSUE_IMAGES = 5;
export const MAX_IMAGE_DIMENSION_PX = 4096;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

// Backwards-compatible aliases (previous iteration of this module).
export const MAX_FILE_SIZE = MAX_IMAGE_SIZE_BYTES;
export const MAX_IMAGE_COUNT = MAX_ISSUE_IMAGES;
export const MAX_DIMENSION = MAX_IMAGE_DIMENSION_PX;
export const ALLOWED_MIME_TYPES: string[] = [...ALLOWED_IMAGE_MIME_TYPES];

export class UploadValidationError extends Error {
  status = 400;

  constructor(message: string) {
    super(message);
    this.name = 'UploadValidationError';
  }
}

export interface UploadValidationResult {
  valid: boolean;
  error?: string;
}

// ---------------------------------------------------------------------------
// Layer 1: File metadata
// ---------------------------------------------------------------------------

export function validateImageFile(
  file: File,
  options: { maxSizeBytes?: number; fieldName?: string } = {},
): void {
  const fieldName = options.fieldName ?? 'file';
  const maxSizeBytes = options.maxSizeBytes ?? MAX_IMAGE_SIZE_BYTES;

  if (!file || file.size === 0) {
    throw new UploadValidationError(`No ${fieldName} uploaded`);
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    throw new UploadValidationError(
      `${fieldName} must be a JPEG, PNG, WebP, or GIF image.`,
    );
  }

  if (file.size > maxSizeBytes) {
    const maxMb = Math.round(maxSizeBytes / (1024 * 1024));
    throw new UploadValidationError(`${fieldName} must be ${maxMb}MB or smaller.`);
  }
}

/**
 * Validate a batch of issue images: enforces the count limit and validates
 * each file. Returns the non-empty files ready for upload.
 */
export function validateIssueImageFiles(files: File[]): File[] {
  const nonEmptyFiles = files.filter((file) => file && file.size > 0);

  if (nonEmptyFiles.length > MAX_ISSUE_IMAGES) {
    throw new UploadValidationError(
      `You can upload at most ${MAX_ISSUE_IMAGES} images per issue.`,
    );
  }

  nonEmptyFiles.forEach((file, index) => {
    validateImageFile(file, { fieldName: `Image ${index + 1}` });
  });

  return nonEmptyFiles;
}

// ---------------------------------------------------------------------------
// Layer 2: Content sniffing (magic bytes) and dimensions
// ---------------------------------------------------------------------------

function bytesEqual(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

/**
 * Detect the real image MIME type from the leading bytes of the file.
 * Returns `null` when the content is not a recognized image format.
 */
export function sniffImageMimeType(bytes: Uint8Array): string | null {
  if (bytesEqual(bytes, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (bytesEqual(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (bytesEqual(bytes, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) || bytesEqual(bytes, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61])) {
    return 'image/gif';
  }
  // RIFF container with WEBP form type: "RIFF" .... "WEBP"
  if (
    bytesEqual(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytesEqual(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return 'image/webp';
  }
  return null;
}

/**
 * Verify the actual bytes of an image. Throws when the content does not match
 * a supported format, or when it contradicts the declared MIME type.
 */
export function validateImageBuffer(
  bytes: Uint8Array,
  options: { declaredMimeType?: string; fieldName?: string } = {},
): void {
  const fieldName = options.fieldName ?? 'file';

  const sniffed = sniffImageMimeType(bytes);
  if (!sniffed || !ALLOWED_IMAGE_MIME_TYPES.has(sniffed)) {
    throw new UploadValidationError(
      `${fieldName} is not a valid JPEG, PNG, WebP, or GIF image.`,
    );
  }

  if (options.declaredMimeType && options.declaredMimeType !== sniffed) {
    throw new UploadValidationError(
      `${fieldName} content does not match its declared type (${options.declaredMimeType}).`,
    );
  }
}

/** Parse image dimensions from raw bytes without decoding the full image. */
export function getImageDimensions(
  bytes: Uint8Array,
): { width: number; height: number } | null {
  try {
    const mime = sniffImageMimeType(bytes);
    if (mime === 'image/png') {
      // IHDR width/height are big-endian uint32 at offsets 16 and 20.
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      return { width: view.getUint32(16), height: view.getUint32(20) };
    }
    if (mime === 'image/gif') {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      return { width: view.getUint16(6, true), height: view.getUint16(8, true) };
    }
    if (mime === 'image/jpeg') {
      return getJpegDimensions(bytes);
    }
    if (mime === 'image/webp') {
      return getWebpDimensions(bytes);
    }
    return null;
  } catch {
    return null;
  }
}

function getJpegDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  let offset = 2; // skip SOI (FF D8)
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = bytes[offset + 1];
    // Standalone markers without a length segment.
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    if (offset + 4 > bytes.length) return null;
    const segmentLength = (bytes[offset + 2] << 8) | bytes[offset + 3];
    // Start-of-Frame markers (excluding DHT/DAC/RST handles above): C0-CF except C4, C8, CC.
    const isStartOfFrame =
      marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isStartOfFrame) {
      if (offset + 9 > bytes.length) return null;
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
    // Canvas dimensions minus one, 24-bit little-endian at offsets 24 and 27.
    const width = 1 + bytes[24] + (bytes[25] << 8) + (bytes[26] << 16);
    const height = 1 + bytes[27] + (bytes[28] << 8) + (bytes[29] << 16);
    return { width, height };
  }
  if (fourCc === 'VP8 ') {
    // Lossy bitstream: 14-bit width/height at offsets 26/28 (little-endian).
    const width = view.getUint16(26, true) & 0x3fff;
    const height = view.getUint16(28, true) & 0x3fff;
    return { width, height };
  }
  if (fourCc === 'VP8L') {
    // Lossless: packed 14-bit dimensions after the 0x2f signature byte.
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

/**
 * Enforce the maximum image dimension (longest edge) using parsed headers.
 */
export function validateImageDimensions(
  bytes: Uint8Array,
  options: { maxDimensionPx?: number; fieldName?: string } = {},
): void {
  const fieldName = options.fieldName ?? 'file';
  const maxDimension = options.maxDimensionPx ?? MAX_IMAGE_DIMENSION_PX;

  const dimensions = getImageDimensions(bytes);
  if (!dimensions) return; // Undetectable dimensions: rely on size/MIME checks.

  const longestEdge = Math.max(dimensions.width, dimensions.height);
  if (longestEdge > maxDimension) {
    throw new UploadValidationError(
      `${fieldName} dimensions (${dimensions.width}x${dimensions.height}) exceed the ${maxDimension}px limit.`,
    );
  }
}

// ---------------------------------------------------------------------------
// Combined pipeline
// ---------------------------------------------------------------------------

/**
 * Run every validation layer for a single uploaded file and return the
 * verified bytes. Throws `UploadValidationError` on any failure.
 */
export async function validateImageUpload(
  file: File,
  options: { maxSizeBytes?: number; maxDimensionPx?: number; fieldName?: string } = {},
): Promise<Buffer> {
  validateImageFile(file, options);
  const buffer = Buffer.from(await file.arrayBuffer());
  validateImageBuffer(buffer, {
    declaredMimeType: file.type,
    fieldName: options.fieldName,
  });
  validateImageDimensions(buffer, options);
  return buffer;
}

// ---------------------------------------------------------------------------
// Result-object style helpers (used by client-side pre-validation)
// ---------------------------------------------------------------------------

export function validateImageFileResult(file: File): UploadValidationResult {
  try {
    validateImageFile(file);
    return { valid: true };
  } catch (error) {
    return {
      valid: false,
      error: error instanceof UploadValidationError ? error.message : 'Invalid file',
    };
  }
}

export function validateImageCount(files: File[]): UploadValidationResult {
  const count = files.filter((file) => file && file.size > 0).length;
  if (count > MAX_ISSUE_IMAGES) {
    return {
      valid: false,
      error: `Too many images: ${count}. Max: ${MAX_ISSUE_IMAGES}`,
    };
  }
  return { valid: true };
}
