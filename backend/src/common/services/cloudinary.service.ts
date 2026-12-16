import { Injectable } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import {
  isValidUnionMediaPublicId as isSharedValidUnionPublicId,
  UNION_MEDIA_FOLDER_PREFIX,
} from '@smart-campus/shared';
import { UploadValidationError } from '../utils/upload-validation';

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
}

function getTrimmedEnv(key: string): string | undefined {
  const value = process.env[key]?.trim().replace(/^['"]|['"]$/g, '');
  return value ? value : undefined;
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

@Injectable()
export class CloudinaryService {
  constructor() {
    this.syncConfig();
  }

  private syncConfig(): {
    configured: boolean;
    cloudName?: string;
    apiKey?: string;
    apiSecret?: string;
  } {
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

    const active = cloudinary.config();
    const resolvedCloudName = cloudName || (active.cloud_name as string | undefined);
    const resolvedApiKey = apiKey || (active.api_key as string | undefined);
    const resolvedApiSecret = apiSecret || (active.api_secret as string | undefined);

    return {
      configured: Boolean(resolvedCloudName && resolvedApiKey && resolvedApiSecret),
      cloudName: resolvedCloudName,
      apiKey: resolvedApiKey,
      apiSecret: resolvedApiSecret,
    };
  }

  createSignedVideoUploadParams(folder: string = 'smart-campus/union') {
    const { configured, cloudName, apiKey, apiSecret } = this.syncConfig();
    if (!configured || !cloudName || !apiKey || !apiSecret) {
      throw Object.assign(
        new Error('must supply cloud_name, api_key, and api_secret'),
        { http_code: 401 },
      );
    }
    const timestamp = Math.round(Date.now() / 1000);
    const signature = cloudinary.utils.api_sign_request({ folder, timestamp }, apiSecret);
    return {
      cloudName,
      apiKey,
      timestamp,
      folder,
      signature,
      resourceType: 'video' as const,
    };
  }

  async uploadMediaBuffer(
    buffer: Buffer,
    folder: string = 'smart-campus/issues',
    resourceType: 'image' | 'video' = 'image',
  ): Promise<CloudinaryUploadResult> {
    const { configured } = this.syncConfig();
    if (!configured) {
      throw Object.assign(
        new Error('must supply cloud_name, api_key, and api_secret'),
        { http_code: 401 },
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
          resource_type: resourceType,
          ...(resourceType === 'image'
            ? { transformation: [{ width: 1920, crop: 'limit', quality: 'auto:good' }] }
            : {}),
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
        },
      );

      if (uploadStream && typeof (uploadStream as { on?: unknown }).on === 'function') {
        uploadStream.on('error', fail);
      }

      uploadStream.end(buffer);
    });
  }

  async uploadImageBuffer(
    buffer: Buffer,
    folder: string = 'smart-campus/issues',
  ): Promise<CloudinaryUploadResult> {
    return this.uploadMediaBuffer(buffer, folder, 'image');
  }

  async uploadVideoBuffer(
    buffer: Buffer,
    folder: string = 'smart-campus/union',
  ): Promise<CloudinaryUploadResult> {
    return this.uploadMediaBuffer(buffer, folder, 'video');
  }

  async deleteAsset(
    publicId: string,
    resourceType: 'image' | 'video' = 'image',
  ): Promise<void> {
    if (!publicId) return;
    try {
      this.syncConfig();
      await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    } catch (err) {
      console.error(`Failed to delete ${resourceType} from Cloudinary:`, err);
    }
  }

  async deleteImage(publicId: string): Promise<void> {
    return this.deleteAsset(publicId, 'image');
  }

  async deleteImagesBulk(publicIds: string[]): Promise<void> {
    if (!publicIds || publicIds.length === 0) return;
    try {
      this.syncConfig();
      await cloudinary.api.delete_resources(publicIds, { resource_type: 'image' });
    } catch (err) {
      console.error('Failed to delete images from Cloudinary in bulk:', err);
    }
  }

  private sanitizeFolderSegment(segment: string): string {
    const clean = segment.trim();
    if (!clean || !/^[a-zA-Z0-9_-]{1,64}$/.test(clean)) {
      throw new Error('Invalid storage owner identifier');
    }
    return clean;
  }

  buildCommentImageFolder(userId: string): string {
    return `smart-campus/comments/${this.sanitizeFolderSegment(userId)}`;
  }

  isCommentImageOwnedByUser(publicId: string | null | undefined, userId: string): boolean {
    if (!publicId || typeof publicId !== 'string') return false;
    try {
      const prefix = `${this.buildCommentImageFolder(userId)}/`;
      if (!publicId.startsWith(prefix)) return false;
      const remainder = publicId.slice(prefix.length);
      return remainder.length > 0 && !remainder.includes('/');
    } catch {
      return false;
    }
  }

  private normalizeFolderPublicId(
    publicId: string | null | undefined,
    folderMarker: string,
  ): string | null {
    if (!publicId || typeof publicId !== 'string') return null;
    const trimmed = publicId.trim();
    if (!trimmed.startsWith(folderMarker) || trimmed.length <= folderMarker.length) {
      return null;
    }
    if (!/^[a-zA-Z0-9._/-]+$/.test(trimmed)) {
      return null;
    }
    if (trimmed.split('/').some((seg) => seg === '' || seg === '.' || seg === '..')) {
      return null;
    }
    return trimmed;
  }

  normalizeUnionMediaPublicId(publicId?: string | null): string | null {
    if (!publicId || typeof publicId !== 'string') return null;
    const trimmed = publicId.trim();
    return isSharedValidUnionPublicId(trimmed) ? trimmed : null;
  }

  isValidUnionMediaPublicId(publicId?: string | null): boolean {
    return this.normalizeUnionMediaPublicId(publicId) !== null;
  }

  private extractFolderPublicId(
    imageUrl: string | null | undefined,
    folderMarker: string,
  ): string | null {
    if (!imageUrl || typeof imageUrl !== 'string') return null;
    if (
      imageUrl.includes('..') ||
      imageUrl.includes('\\') ||
      /%2e/i.test(imageUrl)
    ) {
      return null;
    }
    try {
      const parsed = new URL(imageUrl);
      if (parsed.protocol !== 'https:') return null;
      if (parsed.hostname !== 'res.cloudinary.com' && !parsed.hostname.endsWith('.cloudinary.com')) {
        return null;
      }

      const decodedPath = decodeURIComponent(parsed.pathname);
      if (
        decodedPath.includes('..') ||
        decodedPath.includes('\\') ||
        decodedPath.includes('//')
      ) {
        return null;
      }
      for (let i = 0; i < decodedPath.length; i += 1) {
        if (decodedPath.charCodeAt(i) < 32) {
          return null;
        }
      }

      const uploadMarker = '/upload/';
      const uploadIdx = decodedPath.indexOf(uploadMarker);
      if (uploadIdx === -1) return null;

      const rest = decodedPath.slice(uploadIdx + uploadMarker.length);
      const folderIdx = rest.indexOf(folderMarker);
      if (folderIdx === -1) return null;
      if (folderIdx > 0 && rest[folderIdx - 1] !== '/') return null;

      const assetPath = rest.slice(folderIdx);
      const lastSlash = assetPath.lastIndexOf('/');
      const lastDot = assetPath.lastIndexOf('.');
      const publicId = lastDot > lastSlash ? assetPath.slice(0, lastDot) : assetPath;

      return this.normalizeFolderPublicId(publicId, folderMarker);
    } catch {
      return null;
    }
  }

  extractCommentImagePublicId(imageUrl?: string | null): string | null {
    return this.extractFolderPublicId(imageUrl, 'smart-campus/comments/');
  }

  extractUnionMediaPublicId(imageUrl?: string | null): string | null {
    return this.extractFolderPublicId(imageUrl, UNION_MEDIA_FOLDER_PREFIX);
  }

  resolveImageUploadError(
    error: unknown,
    fallbackMessage: string,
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
        msg,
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
}
