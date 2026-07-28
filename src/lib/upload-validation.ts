export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_ISSUE_IMAGES = 5;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export class UploadValidationError extends Error {
  status = 400;

  constructor(message: string) {
    super(message);
    this.name = 'UploadValidationError';
  }
}

export function validateImageFile(
  file: File,
  options: { maxSizeBytes?: number; fieldName?: string } = {},
) {
  const fieldName = options.fieldName ?? 'file';
  const maxSizeBytes = options.maxSizeBytes ?? MAX_IMAGE_SIZE_BYTES;

  if (!file || file.size === 0) {
    throw new UploadValidationError(`No ${fieldName} uploaded`);
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    throw new UploadValidationError(
      `${fieldName} must be a JPEG, PNG, WebP, or GIF image.`
    );
  }

  if (file.size > maxSizeBytes) {
    const maxMb = Math.round(maxSizeBytes / (1024 * 1024));
    throw new UploadValidationError(`${fieldName} must be ${maxMb}MB or smaller.`);
  }
}

export function validateIssueImageFiles(files: File[]) {
  const nonEmptyFiles = files.filter((file) => file && file.size > 0);

  if (nonEmptyFiles.length > MAX_ISSUE_IMAGES) {
    throw new UploadValidationError(`You can upload at most ${MAX_ISSUE_IMAGES} images per issue.`);
  }

  nonEmptyFiles.forEach((file, index) => {
    validateImageFile(file, { fieldName: `Image ${index + 1}` });
  });

  return nonEmptyFiles;
}
