import { v2 as cloudinary } from 'cloudinary';
import { UploadValidationError } from '@/lib/upload-validation';

function getTrimmedEnv(key: string): string | undefined {
  const value = process.env[key]?.trim().replace(/^['"]|['"]$/g, '');
  return value ? value : undefined;
}

function syncCloudinaryConfig(): { configured: boolean } {
  const cloudinaryUrl = getTrimmedEnv('CLOUDINARY_URL');
  const cloudName = getTrimmedEnv('CLOUDINARY_CLOUD_NAME');
  const apiKey = getTrimmedEnv('CLOUDINARY_API_KEY');
  const apiSecret = getTrimmedEnv('CLOUDINARY_API_SECRET');

  if (cloudName || apiKey || apiSecret) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
  } else if (cloudinaryUrl) {
    cloudinary.config(true);
  }

  return {
    configured: Boolean(cloudinaryUrl || (cloudName && apiKey && apiSecret)),
  };
}

syncCloudinaryConfig();

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
}

export async function uploadImageBuffer(
  buffer: Buffer,
  folder: string = 'smart-campus/issues'
): Promise<CloudinaryUploadResult> {
  const { configured } = syncCloudinaryConfig();
  if (!configured) {
    throw Object.assign(
      new Error('must supply cloud_name, api_key, and api_secret'),
      { http_code: 401 }
    );
  }

  return new Promise((resolve, reject) => {
    let settled = false;

    const fail = (err: unknown) => {
      if (settled) return;
      settled = true;
      if (err instanceof Error) {
        reject(err);
        return;
      }
      const wrapped = new Error(getErrorMessage(err) || 'Cloudinary upload error');
      const code = getCloudinaryHttpCode(err);
      if (code !== undefined) {
        (wrapped as Error & { http_code?: number }).http_code = code;
      }
      reject(wrapped);
    };

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
      },
      (error, result) => {
        if (error || !result) {
          return fail(error || new Error('Upload failed with no result'));
        }
        if (settled) return;
        settled = true;
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    if (uploadStream && typeof (uploadStream as { on?: unknown }).on === 'function') {
      uploadStream.on('error', fail);
    }

    uploadStream.end(buffer);
  });
}

export async function deleteImage(publicId: string): Promise<void> {
  if (!publicId) return;
  try {
    syncCloudinaryConfig();
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (err) {
    console.error('Failed to delete image from Cloudinary:', err);
  }
}

export async function deleteImagesBulk(publicIds: string[]): Promise<void> {
  if (!publicIds || publicIds.length === 0) return;
  try {
    syncCloudinaryConfig();
    await cloudinary.api.delete_resources(publicIds, { resource_type: 'image' });
  } catch (err) {
    console.error('Failed to delete images from Cloudinary in bulk:', err);
  }
}

function extractCloudinaryFolderPublicId(
  imageUrl: string | null | undefined,
  folderMarker: string
): string | null {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  try {
    const parsed = new URL(imageUrl);
    if (!parsed.hostname.endsWith('cloudinary.com')) return null;
    const uploadMarker = '/upload/';
    const uploadIdx = parsed.pathname.indexOf(uploadMarker);
    if (uploadIdx === -1) return null;

    const rest = parsed.pathname.slice(uploadIdx + uploadMarker.length);
    const folderIdx = rest.indexOf(folderMarker);
    if (folderIdx === -1) return null;

    const assetPath = rest.slice(folderIdx);
    const lastDot = assetPath.lastIndexOf('.');
    return lastDot > folderMarker.length ? assetPath.slice(0, lastDot) : assetPath;
  } catch {
    return null;
  }
}

/**
 * Extracts a Cloudinary `public_id` ONLY for uploaded comment attachments inside
 * the `smart-campus/comments/` folder so arbitrary asset deletion is impossible.
 */
export function extractCommentImagePublicId(imageUrl?: string | null): string | null {
  return extractCloudinaryFolderPublicId(imageUrl, 'smart-campus/comments/');
}

/**
 * Extracts a Cloudinary `public_id` ONLY for Union Studio assets uploaded inside
 * the `smart-campus/union/` folder.
 */
export function extractUnionMediaPublicId(imageUrl?: string | null): string | null {
  return extractCloudinaryFolderPublicId(imageUrl, 'smart-campus/union/');
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message?: unknown }).message ?? '');
  }
  return '';
}

function getCloudinaryHttpCode(error: unknown): number | undefined {
  if (error && typeof error === 'object' && 'http_code' in error) {
    const code = Number((error as { http_code?: unknown }).http_code);
    return Number.isFinite(code) ? code : undefined;
  }
  return undefined;
}

export function resolveImageUploadError(
  error: unknown,
  fallbackMessage: string
): { status: number; message: string } {
  if (error instanceof UploadValidationError) {
    return { status: error.status, message: error.message };
  }

  const msg = getErrorMessage(error);
  const httpCode = getCloudinaryHttpCode(error);

  if (
    httpCode === 401 ||
    httpCode === 403 ||
    /invalid cloud_name|must supply api_key|must supply api_secret|invalid signature|unknown api_key/i.test(
      msg
    )
  ) {
    return {
      status: 503,
      message:
        'Image storage (Cloudinary) is misconfigured on the server. Verify CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.',
    };
  }

  if (httpCode === 400 || /invalid image file|unsupported|file size too large/i.test(msg)) {
    return {
      status: 400,
      message: msg || 'Invalid image upload request.',
    };
  }

  if (httpCode !== undefined || /enotfound|etimedout|econnreset|econnrefused|network/i.test(msg)) {
    return {
      status: 502,
      message: 'Image upload service is temporarily unavailable. Please try again.',
    };
  }

  return {
    status: 500,
    message: fallbackMessage,
  };
}
