# Smart Campus

Smart Campus is a full-stack campus facilities issue-reporting platform built with **Next.js**, **PostgreSQL**, **Prisma**, **Cloudinary**, and **Server-Sent Events**. It lets students report campus problems, helps department staff resolve them, and gives administrators tools to manage departments, users, assignments, announcements, analytics, audit logs, and platform security.

---

## Project overview

Universities often receive maintenance issues through informal channels, making reports hard to prioritize and track. Smart Campus centralizes the workflow:

1. Students report issues with location details, optional GPS pins, and image evidence.
2. Issues are routed to operational departments.
3. Department managers assign staff and track work.
4. Staff upload completion photos and move issues to verification.
5. Students verify whether the issue is resolved and can leave ratings/feedback.
6. Admins monitor platform health, assignments, users, departments, announcements, and audit history.

The application is organized around three portals:

- **Student Portal** — report, support, track, and verify issues.
- **Department/Staff Portal** — manage assigned work and department-level operations.
- **Admin Portal** — manage the entire platform.

---

## Tech stack

- **Monorepo:** pnpm workspaces (`frontend/`, `backend/`, `packages/shared/`)
- **Frontend:** Next.js App Router (`frontend/`), React, Tailwind CSS, custom UI components
- **Backend:** NestJS 11 REST API + `@nestjs/schedule` cron + SSE (`backend/`)
- **Database & ORM:** PostgreSQL + Prisma (`backend/prisma/`)
- **Authentication:** JWT access/refresh flow with HttpOnly cookies (proxied via Next.js `/api/*` rewrites)
- **Uploads:** Cloudinary
- **Realtime:** Server-Sent Events (`/api/notifications/stream`) with database polling fallback
- **Validation:** Zod (`packages/shared/`, enforced via NestJS `ZodValidationPipe`)
- **Testing:** Jest + `@nestjs/testing` + Supertest (`backend/test/`), Vitest + Testing Library + MSW (`frontend/tests/`), Playwright + axe-core (`frontend/tests/e2e/`)
- **Package manager:** pnpm

---

## Testing

Backend tests live in `backend/test/`, and frontend/e2e tests live in `frontend/tests/`:

| Layer        | Tooling                                              | Location                           |
| ------------ | ---------------------------------------------------- | ---------------------------------- |
| Backend      | Jest + `@nestjs/testing` + Supertest                 | `backend/test/`                    |
| Frontend Unit| Vitest + Testing Library (jsdom)                     | `frontend/tests/unit/`             |
| API mocks    | MSW (`tests/mocks/`, wired in `tests/setup.ts`)      | shared by frontend unit tests      |
| E2E          | Playwright (chromium)                                | `frontend/tests/e2e/`              |
| A11y         | axe-core via `@axe-core/playwright`                  | `frontend/tests/e2e/accessibility.spec.ts` |

```bash
pnpm test            # Run workspace tests (frontend Vitest + backend Jest)
pnpm build           # Build shared, frontend, and backend packages
pnpm --filter @smart-campus/frontend test:coverage   # Frontend Vitest coverage
pnpm test:e2e        # Playwright (auto-starts frontend; set PLAYWRIGHT_BASE_URL to skip)
pnpm --filter @smart-campus/frontend test:axe        # Accessibility spec only
```

E2E specs navigate relative paths against `baseURL` (default `http://127.0.0.1:3000`); the visual snapshot spec needs its baseline generated on first run (`pnpm exec playwright test --update-snapshots`).

---

## Roles and dashboards

### Student

Student users can:

- View a student dashboard with personal/campus issue summaries.
- Report issues with category, priority, location, optional GPS pin, and images.
- See duplicate-report suggestions before submitting.
- Browse all campus issues.
- View their own reports.
- Open detailed issue pages.
- Upvote/support issues.
- Mark themselves as affected by an issue.
- Provide affected building/floor context.
- Comment on issues with optional images.
- Verify completed work.
- Rate resolution quality and submit feedback.
- Receive notifications.
- Manage profile information.

Main routes:

- `/student/dashboard`
- `/student/report-issue`
- `/student/issues`
- `/student/issues/[id]`
- `/student/my-reports`
- `/student/notifications`
- `/student/profile`

### Department staff

Department users can:

- View department dashboard statistics.
- See assigned tasks or department issues depending on manager status.
- Update issue status within permission scope.
- Upload completion/after photos.
- Add public or internal comments.
- View department analytics.
- Receive notifications.
- Manage their profile.

Permission model:

- Normal staff can update only issues assigned directly to them.
- Department managers can update issues assigned to their department.
- Admins can update all issues.

Main routes:

- `/department/dashboard`
- `/department/assigned-issues`
- `/department/issues`
- `/department/issues/[id]`
- `/department/analytics`
- `/department/notifications`
- `/department/profile`

### Admin

Admins can:

- View platform dashboard metrics.
- View and manage all issues.
- Assign issues to departments.
- Manage departments.
- Manage user roles, department assignments, and manager status.
- View analytics.
- Send campus-wide announcements.
- View notifications.
- Manage profile/security settings.
- View recent audit logs.

Main routes:

- `/admin/dashboard`
- `/admin/issues`
- `/admin/issues/[id]`
- `/admin/assignments`
- `/admin/departments`
- `/admin/users`
- `/admin/analytics`
- `/admin/announcements`
- `/admin/notifications`
- `/admin/profile`
- `/admin/settings`

---

## Main features

### Issue lifecycle

Smart Campus uses the following statuses:

- `REPORTED`
- `ASSIGNED`
- `IN_PROGRESS`
- `VERIFICATION`
- `RESOLVED`
- `REJECTED`

Typical flow:

```text
Student reports issue
  → issue is routed/assigned
  → staff starts work
  → staff uploads after photo
  → issue moves to verification
  → student confirms resolution
  → issue is resolved and rated
```

### Prioritization and impact

Issues support:

- priority levels: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`
- support votes
- affected-student counts
- building/floor affected breakdown
- impact levels: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`
- SLA/ETA display based on priority

### Realtime notifications

Notifications are delivered through Server-Sent Events:

- immediate in-process notification events for single-instance deployments
- database polling fallback for multi-instance deployments

This avoids losing notifications when the app scales beyond one Node process. For very high-scale production, Redis pub/sub, Pusher, Ably, or Supabase Realtime can still be introduced later.

### Upload safety

Image uploads are validated before Cloudinary upload:

- allowed types: JPEG, PNG, WebP, GIF
- maximum size: 5 MB per image
- maximum issue report images: 5

---

## Environment variables

Environment files are split per service:

```bash
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
```

- **`frontend/.env`**: `BACKEND_URL`, `JWT_SECRET` (must match backend for Edge middleware token checks), and `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
- **`backend/.env`**: `PORT`, `CORS_ORIGINS`, `DATABASE_URL`, `JWT_SECRET`, `REFRESH_TOKEN_SECRET`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (or `GOOGLE_CLIENT_ID`), and `CLOUDINARY_*`.

Required variables:

| Variable | Service | Required | Description |
| -------- | ------- | -------- | ----------- |
| `BACKEND_URL` | Frontend | Yes | Origin of the NestJS API server (`http://127.0.0.1:4000` locally). |
| `DATABASE_URL` | Backend | Yes | PostgreSQL connection string used by Prisma. |
| `JWT_SECRET` | Both | Yes in production | Secret used to sign/verify access tokens. Must match across frontend & backend. |
| `REFRESH_TOKEN_SECRET` | Backend | Yes in production | Secret used to hash/verify refresh tokens. |
| `CLOUDINARY_CLOUD_NAME` | Backend | Required for uploads | Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | Backend | Required for uploads | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Backend | Required for uploads | Cloudinary API secret. |

Example:

```env
DATABASE_URL="postgresql://admin:password@localhost:5432/smart_campus?schema=public"
JWT_SECRET="replace-with-a-long-random-secret"
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"
```

Generate a strong JWT secret with:

```bash
openssl rand -base64 32
```

---

## Local setup

### 1. Install dependencies

```bash
pnpm install
```

If `pnpm` is not installed directly, use Corepack:

```bash
corepack enable
corepack pnpm install
```

### 2. Start PostgreSQL

The repository includes a Docker Compose file for local PostgreSQL:

```bash
docker compose up -d
```

This starts a database using:

- user: `admin`
- password: `password`
- database: `smart_campus`
- port: `5432`

### 3. Configure environment

```bash
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
```

Update `DATABASE_URL`, `JWT_SECRET`, `REFRESH_TOKEN_SECRET`, Google OAuth, and Cloudinary values in `backend/.env` and matching `JWT_SECRET` / `BACKEND_URL` in `frontend/.env`.

### 4. Generate Prisma Client

```bash
pnpm prisma:generate
```

### 5. Apply migrations

```bash
pnpm --filter @smart-campus/backend exec prisma migrate deploy
```

For local development, you can also use:

```bash
pnpm --filter @smart-campus/backend exec prisma migrate dev
```

### 6. Seed demo data

```bash
pnpm db:seed
```

### 7. Run the development servers

Start both the NestJS API backend (`http://localhost:4000/api`) and Next.js frontend (`http://localhost:3000`) together:

```bash
pnpm dev
```

Or run them in separate terminals (`pnpm dev:backend`, `pnpm dev:frontend`).

Open:

```text
http://localhost:3000
```

---

## Seed credentials

All seeded users use:

```text
password123
```

Seeded accounts:

| Role | Email | Notes |
| ---- | ----- | ----- |
| Admin | `admin@university.edu` | Full platform access. |
| Staff manager | `staff.water@university.edu` | Water department manager. |
| Staff | `staff.electricity@university.edu` | Electricity department staff. |
| Student | `alice@student.edu` | Demo student. |
| Student | `bob@student.edu` | Demo student. |

---

## Useful scripts

```bash
pnpm dev              # Build shared package and start backend + frontend together
pnpm dev:frontend     # Start Next.js frontend only (http://localhost:3000)
pnpm dev:backend      # Start NestJS API backend only (http://localhost:4000/api)
pnpm build            # Build shared, backend, and frontend packages
pnpm lint             # Run ESLint across workspace packages
pnpm typecheck        # Run TypeScript typecheck across packages
pnpm test             # Run frontend Vitest + backend Jest suites
pnpm prisma:generate  # Generate Prisma Client in backend/
pnpm db:seed          # Seed demo data from backend/prisma/seed.ts
```

---

## API summary

Full details are available in [`docs/API.md`](docs/API.md).

High-level endpoint groups:

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `POST /api/auth/logout-all-devices`
- `GET /api/auth/profile`
- `PATCH /api/auth/profile`
- `POST /api/auth/change-password`
- `GET /api/auth/security-info`
- `GET /api/auth/departments`

### Issues

- `GET /api/issues`
- `POST /api/issues`
- `GET /api/issues/:id`
- `PATCH /api/issues/:id`
- `DELETE /api/issues/:id`
- `GET /api/issues/duplicates`
- `POST /api/issues/:id/upvote`
- `GET /api/issues/:id/impact`
- `POST /api/issues/:id/affected`
- `DELETE /api/issues/:id/affected`
- `GET /api/issues/:id/affected-breakdown`
- `PATCH /api/issues/:id/status`
- `POST /api/issues/:id/after-photo`
- `POST /api/issues/:id/verify`
- `GET /api/issues/:id/comments`
- `POST /api/issues/:id/comments`
- `DELETE /api/issues/:id/comments/:commentId`
- `POST /api/issues/upload`
- `GET /api/issues/department/stats`
- `GET /api/issues/department/analytics`

### Notifications

- `GET /api/notifications`
- `POST /api/notifications/:id/read`
- `POST /api/notifications/announcement`
- `GET /api/notifications/stream`

### Users/departments/admin

- `GET /api/users`
- `PATCH /api/users/:id`
- `GET /api/users/admin/stats`
- `GET /api/users/department-staff`
- `POST /api/users/departments`
- `DELETE /api/users/departments/:id`
- `GET /api/audit-logs`

---

## Demo flow

Use this flow to test the system end-to-end.

### 1. Student reports an issue

1. Login as `alice@student.edu`.
2. Go to `/student/report-issue`.
3. Enter issue details.
4. Add location text and optional GPS pin.
5. Review duplicate suggestions.
6. Upload image evidence.
7. Submit the report.

### 2. Admin assigns/reroutes

1. Login as `admin@university.edu`.
2. Go to `/admin/assignments` or `/admin/issues`.
3. Assign an unassigned issue to an operational department.
4. Check `/admin/settings` to see audit logs for admin actions.

### 3. Department manager assigns staff

1. Login as `staff.water@university.edu`.
2. Go to `/department/issues`.
3. Open an issue assigned to the Water department.
4. Assign a staff member if needed.

### 4. Staff resolves issue

1. Login as assigned staff.
2. Open `/department/assigned-issues`.
3. Move issue to `IN_PROGRESS`.
4. Upload a completion photo.
5. Move issue to `VERIFICATION`.

### 5. Student verifies resolution

1. Login as the original student reporter.
2. Open the issue detail page.
3. Confirm the issue is resolved or reject with a reason.
4. Leave rating/feedback.

---

## Screenshots

Screenshots are not committed in this repository yet. Suggested screenshots for project documentation:

1. Landing page
2. Student dashboard
3. Student report issue form
4. Issue detail with SLA/map pin/comments
5. Department assigned issues view
6. Department issue resolution with after photo
7. Admin dashboard
8. Admin user management
9. Admin audit logs in settings

Recommended location if screenshots are added later:

```text
public/screenshots/
```

Then embed them in this README like:

```md
![Student Dashboard](public/screenshots/student-dashboard.png)
```

---

## Deployment notes

### Database

Use a managed PostgreSQL database in production and set:

```env
DATABASE_URL="postgresql://..."
```

Run migrations during deployment:

```bash
npx prisma migrate deploy
```

### Secrets

Set a strong production `JWT_SECRET`:

```bash
openssl rand -base64 32
```

Never reuse the development placeholder in production.

### Cloudinary

Set the Cloudinary variables in the production environment:

```env
CLOUDINARY_CLOUD_NAME="..."
CLOUDINARY_API_KEY="..."
CLOUDINARY_API_SECRET="..."
```

### Build

Production build command (regenerates Prisma Client cleanly on Vercel):

```bash
pnpm build
```

Start command:

```bash
pnpm start
```

### Vercel / Production Hosting Checklist

When deploying to Vercel (`https://<your-app>.vercel.app` or a custom domain):

1. **Environment variables** (configure for Production and Preview in Vercel Project Settings):
   - `DATABASE_URL`: Managed PostgreSQL / Neon pooled URL with TLS enabled (e.g. `postgresql://...?sslmode=require&pgbouncer=true&connect_timeout=15`).
   - `JWT_SECRET` & `REFRESH_TOKEN_SECRET`: Distinct strong random secrets (`openssl rand -base64 32`).
   - `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (and optional `GOOGLE_CLIENT_ID`): Add your production `https://...` origin in Google Cloud Console → **Authorized JavaScript origins**.
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
   - `FORCE_HTTPS`: Optional (`VERCEL=1` automatically enables `Strict-Transport-Security` and `upgrade-insecure-requests` in `next.config.ts`, while keeping local HTTP dev/start working).
2. **Database migrations & initial seed**: Run `npx prisma migrate deploy` against the production `DATABASE_URL`, and `pnpm db:seed` if seeding initial departments/admin accounts.
3. **Avoid cross-origin `POST` redirects on auth**: Ensure your canonical domain in Vercel doesn't issue cross-origin `307`/`308` redirects between `www` and apex on `/api/auth/*`, or `fetch('/api/auth/login')` will fail in browsers with `Failed to fetch`.
4. **Protocol-aware auth cookies**: `src/lib/auth.ts` (`isHttpsRequest`) sets `Secure` cookies when `x-forwarded-proto` is `https` (Vercel production) and omits `Secure` on plain HTTP (`localhost`), preventing broken local `next start` sessions while staying strict in production.
5. **Realtime SSE**: Keep Server-Sent Events enabled, or replace SSE with Redis/Pusher/Ably/Supabase Realtime if function execution limits require external pub/sub.

---

## CI checks

The following commands should pass before merging/deploying:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

---

## Security notes

- Auth uses HttpOnly cookies for access and refresh tokens.
- Access token lifetime is 15 minutes.
- Refresh tokens rotate and are revoked on logout/password change/logout-all-devices.
- Server-side role checks protect admin, staff, manager, and student actions.
- Admin actions are audited.
- Uploads are type/count/size validated before Cloudinary upload.
