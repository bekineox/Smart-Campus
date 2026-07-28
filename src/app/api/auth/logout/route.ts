import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';
import { clearAuthCookies, getCookieValue, REFRESH_TOKEN_COOKIE } from '@/lib/auth';
import { LogoutSchema } from '@/shared';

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
      const activeTokens = await prisma.refreshToken.findMany({
        where: { revokedAt: null },
      });

      for (const t of activeTokens) {
        const match = await bcrypt.compare(refreshToken, t.tokenHash);
        if (match) {
          await prisma.refreshToken.update({
            where: { id: t.id },
            data: { revokedAt: new Date() },
          });
          break;
        }
      }
    } catch {
      // Best-effort logout: cookies are cleared even if token revocation fails.
    }
  }

  const response = NextResponse.json({ success: true });
  clearAuthCookies(response);
  return response;
}
