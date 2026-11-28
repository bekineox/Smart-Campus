import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveImageUploadError, uploadImageBuffer } from '@/lib/cloudinary';

describe('cloudinary helpers', () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
    vi.restoreAllMocks();
  });

  it('returns 503 configuration message on 401/403 or invalid cloud_name errors', () => {
    const err401 = Object.assign(new Error('Invalid cloud_name smart-campus'), {
      http_code: 401,
    });
    expect(resolveImageUploadError(err401, 'Fallback')).toEqual({
      status: 503,
      message:
        'Image storage (Cloudinary) is misconfigured on the server. Verify CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.',
    });

    const plain403 = { http_code: 403, message: 'Forbidden' };
    expect(resolveImageUploadError(plain403, 'Fallback').status).toBe(503);
  });

  it('fails fast with 401 http_code when Cloudinary env variables are missing', async () => {
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;
    delete process.env.CLOUDINARY_URL;

    await expect(uploadImageBuffer(Buffer.from('test'))).rejects.toMatchObject({
      http_code: 401,
    });
  });
});
