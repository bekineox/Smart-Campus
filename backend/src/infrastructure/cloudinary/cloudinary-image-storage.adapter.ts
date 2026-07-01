import { Injectable } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import * as streamifier from 'streamifier';
import type {
  IImageStorage,
  ImageFile,
  UploadedImage,
} from '../../domain/ports/image-storage.port';

/**
 * Cloudinary Infrastructure Adapter
 *
 * Implements the domain-level IImageStorage port using the Cloudinary v2 SDK.
 * This is the ONLY place in the codebase that directly imports `cloudinary` or `streamifier`.
 *
 * Responsibilities:
 * - Stream-based upload to Cloudinary
 * - Filename sanitization for clean public_ids
 * - Deletion by public_id
 * - Converting domain ImageFile ↔ Cloudinary API calls
 */
@Injectable()
export class CloudinaryImageStorageAdapter implements IImageStorage {
  async uploadImage(
    file: ImageFile,
    folder: string,
  ): Promise<UploadedImage> {
    return this.uploadStream(file.buffer, folder, file.originalName);
  }

  async uploadBuffer(
    buffer: Buffer,
    folder: string,
    filename: string,
  ): Promise<UploadedImage> {
    return this.uploadStream(buffer, folder, filename);
  }

  async deleteImage(publicId: string): Promise<void> {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  }

  /**
   * Core stream upload using the current, non-deprecated Cloudinary v2 API:
   * `cloudinary.uploader.upload_stream` + `streamifier`.
   */
  private uploadStream(
    buffer: Buffer,
    folder: string,
    originalName: string,
  ): Promise<UploadedImage> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          public_id: this.sanitizeFilename(originalName),
        },
        (err, result) => {
          if (err) {
            return reject(
              new Error(
                `Cloudinary upload failed: ${err.message ?? 'Unknown error'}`,
              ),
            );
          }
          if (!result) {
            return reject(
              new Error('Cloudinary upload returned no result'),
            );
          }
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        },
      );

      streamifier.createReadStream(buffer).pipe(uploadStream);
    });
  }

  /**
   * Sanitize a filename to create a clean public_id for Cloudinary.
   * Removes extension and replaces non-alphanumeric chars with underscores.
   */
  private sanitizeFilename(originalName: string): string {
    const base = originalName.replace(/\.[^/.]+$/, ''); // remove extension
    return base
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/_+/g, '_')
      .substring(0, 100); // Cloudinary public_id max ~128 chars
  }
}
