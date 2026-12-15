import { fetchWithAuth } from '@/lib/api';

async function extractUploadErrorMessage(response: Response, fallback: string): Promise<string> {
  if (response.status === 413) {
    return 'Image file is too large for the server limit (max 4MB recommended on serverless hosts).';
  }
  const body = await response.json().catch(() => null);
  if (body && typeof body.message === 'string' && body.message.trim()) {
    return body.message;
  }
  return fallback;
}

export async function uploadIssueAfterPhoto(issueId: string, file: File) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetchWithAuth(`/api/issues/${issueId}/after-photo`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await extractUploadErrorMessage(response, 'Failed to upload completion photo'));
  }

  return response.json();
}

export async function uploadCommentImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetchWithAuth('/api/issues/upload', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await extractUploadErrorMessage(response, 'Failed to upload image'));
  }

  const data = await response.json();
  if (Array.isArray(data) && data.length > 0 && data[0].url) {
    return data[0].url as string;
  }

  throw new Error('Invalid upload response');
}

export async function deleteCommentImage(imageUrl: string): Promise<void> {
  if (!imageUrl) return;
  try {
    await fetchWithAuth('/api/issues/upload', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageUrl }),
    });
  } catch {
    // Non-fatal best-effort cleanup when user removes a pending attachment
  }
}
