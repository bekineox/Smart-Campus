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

- **Default checks after feature edits**: Always run fast targeted checks instead of the full suite:
  1. `.\node_modules\.bin\tsc.cmd --noEmit`
  2. Targeted ESLint on modified files only (`node .\node_modules\eslint\bin\eslint.js <file1> <file2> ...`; use `node ...eslint.js` instead of `eslint.cmd` on Windows when paths contain parentheses like `(portal)`).
  3. Only the relevant `vitest` spec(s) covering the changed code (`.\node_modules\.bin\vitest.cmd run <spec1> <spec2>`).
- **Full suite & production build**: Do **not** run full `vitest run` (50+ files / slow jsdom setup) or `next build --webpack` after normal feature or API-route additions. Reserve them **only** when the user explicitly asks for a full test/build check, before deployment, or when modifying core build/auth infrastructure (`next.config.ts`, `package.json`, `src/lib/auth.ts`, proxy/routing middleware).
