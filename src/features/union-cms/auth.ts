import { NextResponse } from 'next/server';
import { getAuthUser, type AuthenticatedUser } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';

export type UnionCmsAuthResult =
  | { ok: true; user: AuthenticatedUser }
  | { ok: false; response: NextResponse };

/**
 * Verifies an authenticated request holds `union:cms` capability
 * (`UNION_PRESIDENT` or fallback `ADMIN`).
 */
export async function requireUnionCmsEditor(req: Request): Promise<UnionCmsAuthResult> {
  const user = await getAuthUser(req);
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ message: 'Unauthorized' }, { status: 401 }),
    };
  }
  if (!hasPermission(user.role, 'union:cms')) {
    return {
      ok: false,
      response: NextResponse.json(
        { message: 'Union President or Admin access is required.' },
        { status: 403 }
      ),
    };
  }
  return { ok: true, user };
}

/**
 * Converts a display title into a clean URL slug, falling back to a short random suffix if empty.
 */
export function buildUnionSlug(title: string, explicitSlug?: string): string {
  const raw = (explicitSlug || title)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
  if (raw.length >= 2) return raw;
  return `item-${Date.now().toString(36)}`;
}
