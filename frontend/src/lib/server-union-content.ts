import {
  normalizeUnionContentState,
  type UnionContentState,
} from '@/features/landing/useUnionContent';

function getBackendBaseUrl(): string {
  return (process.env.BACKEND_URL || 'http://127.0.0.1:4000').replace(/\/+$/, '');
}

/**
 * Fetches live Union Studio CMS blocks, media URLs, clubs, leadership portraits,
 * news, activities, and opportunities on the server before streaming HTML so public
 * pages render uploaded photos/videos immediately with zero fallback-image flash.
 */
export async function fetchServerUnionContent(): Promise<UnionContentState | undefined> {
  try {
    const response = await fetch(`${getBackendBaseUrl()}/api/public/union-content`, {
      method: 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) {
      return undefined;
    }
    const payload = (await response.json()) as Partial<UnionContentState> | null;
    const normalized = normalizeUnionContentState(payload);
    return normalized.hasLiveData ? normalized : undefined;
  } catch {
    return undefined;
  }
}
