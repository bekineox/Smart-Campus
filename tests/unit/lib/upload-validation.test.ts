import { File as NodeFile } from 'node:buffer';
import { describe, expect, it } from 'vitest';
import {
  getImageDimensions,
  MAX_IMAGE_SIZE_BYTES,
  MAX_ISSUE_IMAGES,
  sniffImageMimeType,
  UploadValidationError,
  validateImageBuffer,
  validateImageCount,
  validateImageDimensions,
  validateImageFile,
  validateImageFileResult,
  validateImageUpload,
  validateIssueImageFiles,
} from '@/lib/upload-validation';

// ---------------------------------------------------------------------------
// Minimal image fixtures (headers are enough: parsing never decodes pixels)
// ---------------------------------------------------------------------------

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function makePng(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(33);
  bytes.set(PNG_SIGNATURE, 0);
  // 4-byte IHDR length (13) at offset 8
  bytes.set([0x00, 0x00, 0x00, 0x0d], 8);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12); // 'IHDR'
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

function makeGif(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(16);
  bytes.set([0x47, 0x49, 0x46, 0x38, 0x39, 0x61], 0); // 'GIF89a'
  const view = new DataView(bytes.buffer);
  view.setUint16(6, width, true);
  view.setUint16(8, height, true);
  return bytes;
}

function makeJpeg(width: number, height: number): Uint8Array {
  // SOI, then SOF0 segment directly.
  return new Uint8Array([
    0xff, 0xd8, // SOI
    0xff, 0xc0, // SOF0 marker
    0x00, 0x11, // segment length (17)
    0x08, // precision
    (height >> 8) & 0xff, height & 0xff,
    (width >> 8) & 0xff, width & 0xff,
  ]);
}

function makeWebpVp8x(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(30);
  bytes.set([0x52, 0x49, 0x46, 0x46], 0); // 'RIFF'
  bytes.set([0x57, 0x45, 0x42, 0x50], 8); // 'WEBP'
  bytes.set([0x56, 0x50, 0x38, 0x58], 12); // 'VP8X'
  const w = width - 1;
  const h = height - 1;
  bytes[24] = w & 0xff;
  bytes[25] = (w >> 8) & 0xff;
  bytes[26] = (w >> 16) & 0xff;
  bytes[27] = h & 0xff;
  bytes[28] = (h >> 8) & 0xff;
  bytes[29] = (h >> 16) & 0xff;
  return bytes;
}

function makeFile(bytes: Uint8Array, type = 'image/png', name = 'photo.png'): File {
  // Use Node's File implementation: it exposes arrayBuffer() (unlike jsdom's)
  // and matches what route handlers receive at runtime.
  return new NodeFile([bytes], name, { type }) as unknown as File;
}

// ---------------------------------------------------------------------------

describe('validateImageFile', () => {
  it('accepts supported image types within the size limit', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp', 'image/gif']) {
      expect(() => validateImageFile(makeFile(makePng(10, 10), type))).not.toThrow();
    }
  });

  it('rejects unsupported MIME types with a 400 UploadValidationError', () => {
    try {
      validateImageFile(makeFile(makePng(10, 10), 'image/svg+xml'));
      expect.unreachable('should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(UploadValidationError);
      expect((error as UploadValidationError).status).toBe(400);
    }
  });

  it('rejects files larger than the limit', () => {
    const huge = new Uint8Array(MAX_IMAGE_SIZE_BYTES + 1);
    expect(() => validateImageFile(makeFile(huge, 'image/png'))).toThrow(UploadValidationError);
  });

  it('rejects empty files', () => {
    expect(() => validateImageFile(makeFile(new Uint8Array(0)))).toThrow(UploadValidationError);
  });
});

describe('validateIssueImageFiles', () => {
  it('returns non-empty files and validates each one', () => {
    const files = [
      makeFile(makePng(10, 10)),
      makeFile(new Uint8Array(0)), // ignored
      makeFile(makeGif(10, 10), 'image/gif', 'anim.gif'),
    ];
    const result = validateIssueImageFiles(files);
    expect(result).toHaveLength(2);
  });

  it(`rejects batches over ${MAX_ISSUE_IMAGES} images`, () => {
    const files = Array.from({ length: MAX_ISSUE_IMAGES + 1 }, () => makeFile(makePng(10, 10)));
    expect(() => validateIssueImageFiles(files)).toThrow(UploadValidationError);
  });
});

describe('sniffImageMimeType', () => {
  it('detects formats from magic bytes', () => {
    expect(sniffImageMimeType(makePng(1, 1))).toBe('image/png');
    expect(sniffImageMimeType(makeGif(1, 1))).toBe('image/gif');
    expect(sniffImageMimeType(makeJpeg(1, 1))).toBe('image/jpeg');
    expect(sniffImageMimeType(makeWebpVp8x(1, 1))).toBe('image/webp');
  });

  it('returns null for non-image content', () => {
    expect(sniffImageMimeType(new TextEncoder().encode('<svg></svg>'))).toBeNull();
    expect(sniffImageMimeType(new Uint8Array([0x25, 0x50, 0x44, 0x46]))).toBeNull(); // %PDF
  });
});

describe('validateImageBuffer', () => {
  it('passes when content matches the declared type', () => {
    expect(() =>
      validateImageBuffer(makePng(10, 10), { declaredMimeType: 'image/png' }),
    ).not.toThrow();
  });

  it('rejects content that is not a supported image', () => {
    expect(() =>
      validateImageBuffer(new TextEncoder().encode('not an image'), {
        declaredMimeType: 'image/png',
      }),
    ).toThrow(UploadValidationError);
  });

  it('rejects content mismatched with the declared type (spoofing)', () => {
    expect(() =>
      validateImageBuffer(makePng(10, 10), { declaredMimeType: 'image/jpeg' }),
    ).toThrow(/does not match/);
  });
});

describe('getImageDimensions', () => {
  it('parses PNG IHDR', () => {
    expect(getImageDimensions(makePng(512, 256))).toEqual({ width: 512, height: 256 });
  });

  it('parses GIF logical screen descriptor', () => {
    expect(getImageDimensions(makeGif(320, 240))).toEqual({ width: 320, height: 240 });
  });

  it('parses JPEG SOF segment', () => {
    expect(getImageDimensions(makeJpeg(1024, 768))).toEqual({ width: 1024, height: 768 });
  });

  it('parses WebP VP8X canvas size', () => {
    expect(getImageDimensions(makeWebpVp8x(800, 600))).toEqual({ width: 800, height: 600 });
  });
});

describe('validateImageDimensions', () => {
  it('accepts images within the limit', () => {
    expect(() => validateImageDimensions(makePng(100, 100))).not.toThrow();
  });

  it('rejects images larger than the limit', () => {
    expect(() =>
      validateImageDimensions(makePng(5000, 100), { maxDimensionPx: 4096 }),
    ).toThrow(/exceed the 4096px limit/);
  });
});

describe('validateImageUpload (full pipeline)', () => {
  it('returns verified bytes for a valid upload', async () => {
    const result = await validateImageUpload(makeFile(makePng(100, 100)));
    expect(Buffer.isBuffer(result)).toBe(true);
    expect(result.byteLength).toBe(33);
  });

  it('rejects when declared type does not match content', async () => {
    await expect(
      validateImageUpload(makeFile(makePng(100, 100), 'image/jpeg')),
    ).rejects.toThrow(UploadValidationError);
  });
});

describe('result-style helpers', () => {
  it('validateImageFileResult mirrors the throwing API', () => {
    expect(validateImageFileResult(makeFile(makePng(10, 10)))).toEqual({ valid: true });
    const bad = validateImageFileResult(makeFile(makePng(10, 10), 'text/plain'));
    expect(bad.valid).toBe(false);
    expect(bad.error).toBeTruthy();
  });

  it('validateImageCount enforces the batch limit', () => {
    const files = Array.from({ length: MAX_ISSUE_IMAGES + 1 }, () => makeFile(makePng(1, 1)));
    expect(validateImageCount(files).valid).toBe(false);
    expect(validateImageCount(files.slice(0, 2))).toEqual({ valid: true });
  });
});
