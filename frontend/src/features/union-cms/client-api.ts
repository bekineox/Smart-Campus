import { fetchWithAuth } from '@/lib/api';
import { clearUnionContentCache } from '@/features/landing/useUnionContent';

export interface CmsPageBlockRecord {
  id: string;
  pageKey: string;
  sectionKey: string;
  eyebrow: string | null;
  headline: string | null;
  subheadline: string | null;
  body: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  secondaryCtaLabel: string | null;
  secondaryCtaHref: string | null;
  imageUrl: string | null;
  imagePublicId: string | null;
  imageAlt: string | null;
  metaJson?: Record<string, unknown> | null;
  updatedAt: string;
}

export async function cmsJsonRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetchWithAuth(url, {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body && !(init.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...(init?.headers ?? {}),
    },
  });

  const data = (await res.json().catch(() => ({}))) as { message?: string } & T;
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  const method = (init?.method ?? 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    clearUnionContentCache();
  }
  return data;
}

export async function uploadStudioPhoto(file: File): Promise<{ url: string; publicId: string }> {
  const formData = new FormData();
  formData.append('file', file);
  return cmsJsonRequest<{ url: string; publicId: string }>('/api/union-cms/media', {
    method: 'POST',
    body: formData,
  });
}

export async function deleteStudioMedia(payload: {
  publicId?: string | null;
  imageUrl?: string | null;
}): Promise<void> {
  if (!payload.publicId && !payload.imageUrl) return;
  try {
    await cmsJsonRequest('/api/union-cms/media', {
      method: 'DELETE',
      body: JSON.stringify({
        ...(payload.publicId ? { publicId: payload.publicId } : {}),
        ...(payload.imageUrl ? { imageUrl: payload.imageUrl } : {}),
      }),
    });
  } catch {
    // Non-fatal best-effort cleanup when discarding an uncommitted upload
  }
}

export interface SignedVideoUploadParams {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
  resourceType: 'video';
}

function uploadVideoDirectToCloudinary(
  file: File,
  sig: SignedVideoUploadParams,
  onProgress?: (percent: number) => void
): Promise<{ url: string; publicId: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(sig.cloudName)}/video/upload`;

    xhr.open('POST', endpoint);

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && evt.total > 0) {
          onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
        }
      };
    }

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as {
          secure_url?: string;
          public_id?: string;
          error?: { message?: string };
        };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.secure_url && parsed.public_id) {
          onProgress?.(100);
          resolve({ url: parsed.secure_url, publicId: parsed.public_id });
          return;
        }
        reject(new Error(parsed.error?.message || `Cloudinary upload failed (${xhr.status})`));
      } catch {
        reject(new Error(`Cloudinary upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading video directly to Cloudinary.'));
    };

    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', sig.apiKey);
    formData.append('timestamp', String(sig.timestamp));
    formData.append('folder', sig.folder);
    formData.append('signature', sig.signature);
    xhr.send(formData);
  });
}

export async function uploadStudioVideo(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ url: string; publicId: string }> {
  try {
    const sig = await cmsJsonRequest<SignedVideoUploadParams>('/api/union-cms/video/signature', {
      method: 'POST',
    });
    if (sig?.cloudName && sig?.signature && sig?.apiKey) {
      return await uploadVideoDirectToCloudinary(file, sig, onProgress);
    }
  } catch (err) {
    // Only fall back to backend upload if signature endpoint itself isn't available;
    // propagate real Cloudinary upload errors clearly.
    const msg = err instanceof Error ? err.message : '';
    if (!msg.includes('404') && !msg.includes('Cannot POST') && msg.includes('Cloudinary')) {
      throw err;
    }
  }

  const formData = new FormData();
  formData.append('file', file);
  return cmsJsonRequest<{ url: string; publicId: string }>('/api/union-cms/video', {
    method: 'POST',
    body: formData,
  });
}
