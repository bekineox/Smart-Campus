import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { deleteImage, deleteImagesBulk } from '../../../src/lib/cloudinary';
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
      // @ts-ignore testing invalid input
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
});
