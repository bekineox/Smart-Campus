<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `frontend/node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Monorepo Architecture (`frontend/`, `backend/`, `packages/shared/`)

- **Frontend (`frontend/`)**: Next.js 16 App Router (`frontend/src/`). Proxies `/api/:path*` via `afterFiles` rewrites in `frontend/next.config.ts` to `${BACKEND_URL || 'http://127.0.0.1:4000'}/api/:path*` to preserve same-origin HttpOnly cookies. Contains zero Prisma/database code; server-side auth checks call the backend via `frontend/src/lib/server-auth.ts`.
- **Backend (`backend/`)**: NestJS 11 REST API + `@nestjs/schedule` cron + SSE stream (`backend/src/`), Prisma ORM + PostgreSQL (`backend/prisma/`). Global prefix `/api` and `GlobalExceptionFilter` (`{ message, errors }`) configured in `backend/src/main.ts`.
- **Shared (`packages/shared/`)**: `@smart-campus/shared` workspace package holding Zod schemas, RBAC permission maps, SLA utilities, scoring logic, and domain helpers imported by both `frontend/` and `backend/`. Rebuild (`.\node_modules\.bin\tsc.cmd -p packages\shared\tsconfig.json`) after editing `packages/shared/src/`.

## Vercel & Production Deployment Guardrails

- **HTTPS security headers (`frontend/next.config.ts`)**: Only emit `Strict-Transport-Security` and CSP `upgrade-insecure-requests` when `FORCE_HTTPS === "true" || VERCEL === "1"`. Sending them unconditionally breaks plain-HTTP local `next dev` / `next start` (`fetch` gets upgraded to non-existent `https://`, surfacing `Failed to fetch`).
- **Cookie `Secure` flag (`backend/src/modules/auth/auth-token.service.ts`)**: Never hardcode `secure: process.env.NODE_ENV === "production"`. Always pass `req` into `setAuthCookies` / `clearAuthCookies` so `isHttpsRequest(req)` inspects `x-forwarded-proto` / `req.protocol` (`true` on HTTPS, `false` on local HTTP).
- **Build & Prisma (`backend/package.json` vs `frontend/package.json`)**: Backend builds generate Prisma Client cleanly (`pnpm --filter @smart-campus/backend prisma:generate && pnpm --filter @smart-campus/backend build` or `render.yaml` / `backend/Dockerfile`); `frontend/package.json` builds `@smart-campus/shared` and runs `"next build"` cleanly without Prisma.
- **Required env vars**:
  - `backend/`: `DATABASE_URL` (Neon/Postgres pooled TLS URL with `sslmode=require`), `JWT_SECRET`, `REFRESH_TOKEN_SECRET`, `CORS_ORIGINS`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (or `GOOGLE_CLIENT_ID`), and `CLOUDINARY_*`.
  - `frontend/`: `BACKEND_URL` (origin of deployed NestJS service), `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
- **Database errors in auth routes**: Auth endpoints (`/api/auth/login`, `register`, `google`, `refresh`) must handle `isDatabaseConnectionError` (`503`) cleanly via `GlobalExceptionFilter` rather than crashing with unhandled errors.

## Verification & Test Workflow

- **Default checks after feature edits**: Always run fast targeted checks instead of the full suite:
  1. Typecheck:
     - `.\node_modules\.bin\tsc.cmd -p packages\shared\tsconfig.json --noEmit`
     - `frontend\node_modules\.bin\tsc.cmd -p frontend\tsconfig.json --noEmit`
     - `Set-Location backend; .\node_modules\.bin\tsc.cmd -p tsconfig.json --noEmit`
  2. Targeted ESLint on modified files only (`node .\node_modules\eslint\bin\eslint.js <file1> <file2> ...`; use `node ...eslint.js` instead of `eslint.cmd` on Windows when paths contain parentheses like `(portal)`).
  3. Only the relevant `vitest` (`frontend/`) or `jest` (`backend/`) spec(s) covering the changed code.
- **Full suite & production build**: Do **not** run full `vitest run` (50+ files / slow jsdom setup) or `next build` after normal feature or API-route additions. Reserve them **only** when the user explicitly asks for a full test/build check, before deployment, or when modifying core build/auth infrastructure (`frontend/next.config.ts`, `package.json`, `backend/src/modules/auth/*`, `frontend/src/proxy.ts`).
