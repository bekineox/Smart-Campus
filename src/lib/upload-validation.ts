export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const MAX_IMAGE_COUNT = 5;
export const MAX_DIMENSION = 4096;

export interface UploadValidationResult {
  valid: boolean;
  error?: string;
}

export function validateImageFile(file: File): UploadValidationResult {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return { valid: false, error: `Invalid MIME type: ${file.type}. Allowed: ${ALLOWED_MIME_TYPES.join(', ')}` };
  }
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: `File too large: ${(file.size / 1024 / 1024).toFixed(2)}MB. Max: ${MAX_FILE_SIZE / 1024 / 1024}MB` };
  }
  return { valid: true };
}

export function validateImageCount(files: File[]): UploadValidationResult {
  if (files.length > MAX_IMAGE_COUNT) {
    return { valid: false, error: `Too many images: ${files.length}. Max: ${MAX_IMAGE_COUNT}` };
  }
  return { valid: true };
}
