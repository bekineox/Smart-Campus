<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Vercel & Production Deployment Guardrails

- **HTTPS security headers (`next.config.ts`)**: Only emit `Strict-Transport-Security` and CSP `upgrade-insecure-requests` when `FORCE_HTTPS === "true" || VERCEL === "1"`. Sending them unconditionally breaks plain-HTTP local `next dev` / `next start` (`fetch` gets upgraded to non-existent `https://`, surfacing `Failed to fetch`).
- **Cookie `Secure` flag (`src/lib/auth.ts`)**: Never hardcode `secure: process.env.NODE_ENV === "production"`. Always pass `req` into `setAuthCookies` / `clearAuthCookies` so `isHttpsRequest(req)` inspects `x-forwarded-proto` / `req.url` (`true` on Vercel HTTPS, `false` on local HTTP).
- **Build & Prisma (`package.json`)**: Keep `"build": "prisma generate && next build"` so Vercel cached builds always regenerate Prisma Client for the deployment runtime.
- **Required Vercel env vars**: `DATABASE_URL` (Neon/Postgres pooled TLS URL with `sslmode=require`), `JWT_SECRET`, `REFRESH_TOKEN_SECRET`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, and Cloudinary credentials.
- **Database errors in auth routes**: Auth endpoints (`/api/auth/login`, `register`, `google`, `refresh`) must use `isDatabaseConnectionError` (`503`) and safe JSON parsing (`parseJsonBody` -> `400`) rather than crashing with unhandled errors.

## Verification & Test Workflow

- **Fast checks during iteration**: Run `.\node_modules\.bin\tsc.cmd --noEmit`, targeted `eslint` on modified files, and only the relevant `vitest` spec(s) (`vitest run <path>`).
- **Full suite & production build**: Reserve full `vitest run` (30 files / jsdom setup) and `next build --webpack` for the final pre-release check or after changes to auth, API routes, `next.config.ts`, `package.json`, or routing.
