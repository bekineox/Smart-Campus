/**
 * Image Storage Port (Interface)
 *
 * Defines the contract that any image-storage adapter must fulfill.
 * The domain layer depends on this abstraction, not on Cloudinary,
 * AWS S3, Azure Blob, or any concrete implementation.
 */

export interface ImageFile {
  /** Raw file buffer */
  buffer: Buffer;
  /** Original filename from the client */
  originalName: string;
  /** MIME type (e.g. 'image/jpeg') */
  mimeType: string;
}

export interface UploadedImage {
  /** HTTPS URL of the uploaded image */
  url: string;
  /** Cloudinary/S3 public identifier used for deletion */
  publicId: string;
}

export interface IImageStorage {
  /**
   * Upload an image file to the configured storage backend.
   *
   * @param file - Domain-level image file abstraction (no Express dependency)
   * @param folder - Logical folder path (e.g. 'smart-campus/issues')
   * @returns Metadata of the uploaded image
   */
  uploadImage(file: ImageFile, folder: string): Promise<UploadedImage>;

  /**
   * Permanently delete an image from storage by its public identifier.
   *
   * @param publicId - The identifier returned by uploadImage
   */
  deleteImage(publicId: string): Promise<void>;

  /**
   * Upload a raw buffer to storage with an explicit filename.
   * Useful for after-photos or generated images.
   *
   * @param buffer - Raw image bytes
   * @param folder - Logical folder path
   * @param filename - Desired filename (extension will be sanitized)
   * @returns Metadata of the uploaded image
   */
  uploadBuffer(
    buffer: Buffer,
    folder: string,
    filename: string,
  ): Promise<UploadedImage>;
}
