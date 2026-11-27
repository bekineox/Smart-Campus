import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  clearAuthCookies,
  getCookieValue,
  hashRefreshToken,
  REFRESH_TOKEN_COOKIE,
} from '@/lib/auth';
import { LogoutSchema } from '@/shared';

/**
 * Read the refresh token from the HttpOnly cookie, falling back to the
 * JSON body for legacy Bearer-style clients while the UI migrates.
 */
async function readRefreshToken(req: Request): Promise<string | null> {
  const cookieToken = getCookieValue(req, REFRESH_TOKEN_COOKIE);
  if (cookieToken) return cookieToken;

  try {
    const body = await req.json();
    const validated = LogoutSchema.safeParse(body);
    return validated.success ? validated.data.refreshToken : null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const refreshToken = await readRefreshToken(req);

  if (refreshToken) {
    try {
      // Indexed HMAC lookup: revoke exactly the presented session token.
      const tokenHash = hashRefreshToken(refreshToken);
      const token = await prisma.refreshToken.findFirst({
        where: { tokenHash, revokedAt: null },
      });

      if (token) {
        await prisma.refreshToken.update({
          where: { id: token.id },
          data: { revokedAt: new Date() },
        });
      }
    } catch {
      // Best-effort logout: cookies are cleared even if token revocation fails.
    }
  }

  const response = NextResponse.json({ success: true });
  clearAuthCookies(response, req);
  return response;
}
