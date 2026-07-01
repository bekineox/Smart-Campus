import { Injectable, BadRequestException } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { UploadApiResponse } from 'cloudinary';
import * as streamifier from 'streamifier';

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
}

@Injectable()
export class CloudinaryService {
  /**
   * Upload an image buffer to Cloudinary via streaming upload.
   *
   * @param file - Multer file object (buffer, mimetype, originalname)
   * @param folder - Cloudinary folder path (e.g. 'smart-campus/issues')
   * @returns Object containing secure_url and public_id
   */
  async uploadImage(
    file: Express.Multer.File,
    folder: string,
  ): Promise<CloudinaryUploadResult> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          // Optional: keep original filename as display name
          public_id: this.sanitizeFilename(file.originalname),
        },
        (err, result) => {
          if (err) {
            return reject(
              new BadRequestException(
                `Cloudinary upload failed: ${err.message || 'Unknown error'}`,
              ),
            );
          }
          if (!result) {
            return reject(
              new BadRequestException('Cloudinary upload returned no result'),
            );
          }
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        },
      );

      streamifier.createReadStream(file.buffer).pipe(uploadStream);
    });
  }

  /**
   * Delete an image from Cloudinary by its public_id.
   *
   * @param publicId - Cloudinary public_id (e.g. 'smart-campus/issues/abc123')
   */
  async deleteImage(publicId: string): Promise<void> {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: 'image',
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
