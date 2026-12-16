import { fetchWithAuth } from '@/lib/api';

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

export async function uploadStudioVideo(file: File): Promise<{ url: string; publicId: string }> {
  const formData = new FormData();
  formData.append('file', file);
  return cmsJsonRequest<{ url: string; publicId: string }>('/api/union-cms/video', {
    method: 'POST',
    body: formData,
  });
}
