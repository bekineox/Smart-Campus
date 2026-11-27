import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  uploadImageBuffer,
  deleteImage,
  deleteImagesBulk,
  resolveImageUploadError,
} from '../../../src/lib/cloudinary';
import { UploadValidationError } from '../../../src/lib/upload-validation';
import { v2 as cloudinary } from 'cloudinary';

vi.mock('cloudinary', () => ({
  v2: {
    config: vi.fn(),
    uploader: {
      upload_stream: vi.fn(),
      destroy: vi.fn(),
    },
    api: {
      delete_resources: vi.fn(),
    },
  },
}));

describe('cloudinary', () => {
  const originalConsoleError = console.error;

  beforeEach(() => {
    vi.clearAllMocks();
    console.error = vi.fn();
  });

  afterEach(() => {
    console.error = originalConsoleError;
  });

  describe('uploadImageBuffer', () => {
    it('should upload an image buffer successfully', async () => {
      const mockBuffer = Buffer.from('test-image-data');
      const mockResult = {
        secure_url: 'https://res.cloudinary.com/demo/image/upload/test-id.jpg',
        public_id: 'test-folder/test-id'
      };

      const mockUploadStream = {
        end: vi.fn()
      };

      vi.mocked(cloudinary.uploader.upload_stream).mockImplementationOnce((_options?: any, callback?: any) => {
        process.nextTick(() => callback && callback(undefined, mockResult as any));
        return mockUploadStream as any;
      });

      const result = await uploadImageBuffer(mockBuffer, 'test-folder');

      expect(cloudinary.uploader.upload_stream).toHaveBeenCalledWith(
        { folder: 'test-folder', resource_type: 'image' },
        expect.any(Function)
      );
      expect(mockUploadStream.end).toHaveBeenCalledWith(mockBuffer);
      expect(result).toEqual({
        url: mockResult.secure_url,
        publicId: mockResult.public_id
      });
    });

    it('should use default folder if not provided', async () => {
      const mockBuffer = Buffer.from('test-image-data');
      const mockResult = {
        secure_url: 'url',
        public_id: 'id'
      };

      const mockUploadStream = {
        end: vi.fn()
      };

      vi.mocked(cloudinary.uploader.upload_stream).mockImplementationOnce((_options?: any, callback?: any) => {
        process.nextTick(() => callback && callback(undefined, mockResult as any));
        return mockUploadStream as any;
      });

      await uploadImageBuffer(mockBuffer);

      expect(cloudinary.uploader.upload_stream).toHaveBeenCalledWith(
        { folder: 'smart-campus/issues', resource_type: 'image' },
        expect.any(Function)
      );
    });

    it('should reject if cloudinary returns an error', async () => {
      const mockBuffer = Buffer.from('test-image-data');
      const mockError = new Error('Cloudinary upload error');

      const mockUploadStream = {
        end: vi.fn()
      };

      vi.mocked(cloudinary.uploader.upload_stream).mockImplementationOnce((_options?: any, callback?: any) => {
        process.nextTick(() => callback && callback(mockError, undefined));
        return mockUploadStream as any;
      });

      await expect(uploadImageBuffer(mockBuffer)).rejects.toThrow('Cloudinary upload error');
    });

    it('should reject if cloudinary returns no result', async () => {
      const mockBuffer = Buffer.from('test-image-data');

      const mockUploadStream = {
        end: vi.fn()
      };

      vi.mocked(cloudinary.uploader.upload_stream).mockImplementationOnce((_options?: any, callback?: any) => {
        process.nextTick(() => callback && callback(undefined, undefined));
        return mockUploadStream as any;
      });

      await expect(uploadImageBuffer(mockBuffer)).rejects.toThrow('Upload failed with no result');
    });
  });

  describe('deleteImage', () => {
    it('should delete an image successfully', async () => {
      vi.mocked(cloudinary.uploader.destroy).mockResolvedValueOnce({ result: 'ok' });

      await deleteImage('test-public-id');

      expect(cloudinary.uploader.destroy).toHaveBeenCalledWith('test-public-id', { resource_type: 'image' });
      expect(console.error).not.toHaveBeenCalled();
    });

    it('should catch and log an error when destroy fails', async () => {
      const error = new Error('Cloudinary error');
      vi.mocked(cloudinary.uploader.destroy).mockRejectedValueOnce(error);

      await deleteImage('test-public-id');

      expect(cloudinary.uploader.destroy).toHaveBeenCalledWith('test-public-id', { resource_type: 'image' });
      expect(console.error).toHaveBeenCalledWith('Failed to delete image from Cloudinary:', error);
    });
  });

  describe('deleteImagesBulk', () => {
    it('should return early if publicIds is empty', async () => {
      await deleteImagesBulk([]);

      expect(cloudinary.api.delete_resources).not.toHaveBeenCalled();
    });

    it('should return early if publicIds is undefined', async () => {
      // @ts-expect-error testing invalid input
      await deleteImagesBulk(undefined);

      expect(cloudinary.api.delete_resources).not.toHaveBeenCalled();
    });

    it('should delete images successfully', async () => {
      vi.mocked(cloudinary.api.delete_resources).mockResolvedValueOnce({ deleted: {} });

      await deleteImagesBulk(['id1', 'id2']);

      expect(cloudinary.api.delete_resources).toHaveBeenCalledWith(['id1', 'id2'], { resource_type: 'image' });
      expect(console.error).not.toHaveBeenCalled();
    });

    it('should catch and log an error when bulk delete fails', async () => {
      const error = new Error('Cloudinary bulk error');
      vi.mocked(cloudinary.api.delete_resources).mockRejectedValueOnce(error);

      await deleteImagesBulk(['id1', 'id2']);

      expect(cloudinary.api.delete_resources).toHaveBeenCalledWith(['id1', 'id2'], { resource_type: 'image' });
      expect(console.error).toHaveBeenCalledWith('Failed to delete images from Cloudinary in bulk:', error);
    });
  });

  describe('resolveImageUploadError', () => {
    it('maps UploadValidationError to 400', () => {
      const result = resolveImageUploadError(
        new UploadValidationError('Image too large'),
        'Fallback'
      );
      expect(result).toEqual({ status: 400, message: 'Image too large' });
    });

    it('maps Cloudinary 401/Invalid cloud_name errors to 503 with config hint', () => {
      const result = resolveImageUploadError(
        { http_code: 401, message: 'Invalid cloud_name smart-campus' },
        'Fallback'
      );
      expect(result.status).toBe(503);
      expect(result.message).toContain('Cloudinary');
    });

    it('maps unknown errors to 500 with fallback', () => {
      const result = resolveImageUploadError(new Error('unexpected failure'), 'Fallback');
      expect(result).toEqual({ status: 500, message: 'Fallback' });
    });
  });
});
