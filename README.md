# 🎓 Smart Campus — Issue Reporting Platform

A modern, full-stack platform for reporting, tracking, and resolving campus facility issues in real-time. Built for students, staff, and administrators.

![Next.js](https://img.shields.io/badge/Next.js-16.2-black?logo=next.js)
![NestJS](https://img.shields.io/badge/NestJS-11-red?logo=nestjs)
![Prisma](https://img.shields.io/badge/Prisma-6-blue?logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-blue?logo=postgresql)
![Tailwind](https://img.shields.io/badge/Tailwind-4-38B2AC?logo=tailwindcss)

---

## 📋 Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Schema](#database-schema)
- [API Reference](#api-reference)
- [UI Design System](#ui-design-system)
- [Pages & Routes](#pages--routes)
- [Features](#features)
- [Development Scripts](#development-scripts)
- [Deployment](#deployment)
- [Contributing](#contributing)

---

## Overview

Smart Campus allows university students and staff to:

- **Report** facility issues (broken AC, water leaks, electrical faults, etc.)
- **Track** issue progress in real-time through status updates
- **Vote** on issues to prioritize what matters most
- **Receive** notifications when issue statuses change
- **Manage** issues through an admin dashboard
- **Verify** resolutions and provide feedback ratings
- **Analyze** department performance with KPIs and analytics

The platform communicates four core values through its design:
- 🟦 **Trust** — Official university system feel
- 🟩 **Transparency** — Open issue tracking
- 🟨 **Urgency** — Issues need action
- ⚡ **Speed** — Quick reporting & updates

---

## Tech Stack

| Layer        | Technology                          |
| ------------ | ----------------------------------- |
| **Frontend** | Next.js 16 (Turbopack), React 19   |
| **Styling**  | Tailwind CSS 4, shadcn/ui          |
| **Icons**    | Lucide React                        |
| **State**    | TanStack React Query                |
| **Backend**  | NestJS 11, Passport.js, JWT         |
| **ORM**      | Prisma 6                            |
| **Database** | PostgreSQL (Neon — cloud hosted)    |
| **Validation** | Zod (shared schemas)              |
| **Monorepo** | pnpm workspaces                     |
| **Security** | bcrypt, JWT token versioning, rate limiting, XSS sanitization |

---

## Project Structure

```
Smart Campus/
├── package.json              # Root workspace config & scripts
├── pnpm-workspace.yaml       # pnpm workspace definition
├── docker-compose.yml        # Local PostgreSQL via Docker
│
├── shared/                   # 📦 Shared package (@smart-campus/shared)
│   ├── package.json
│   └── src/
│       └── index.ts          # Zod schemas, DTOs, enums, utilities
│
├── backend/                  # 🔧 NestJS API server (port 3001)
│   ├── package.json
│   ├── .env / .env.example   # Environment variables
│   ├── prisma/
│   │   ├── schema.prisma     # Database schema
│   │   └── seed.ts           # Dev seed data
│   └── src/
│       ├── main.ts           # App entry point + Swagger + global guards/pipes
│       ├── app.module.ts     # Root module + ThrottlerModule + bootstrap seeding
│       ├── common/pipes/
│       │   └── sanitize-html.pipe.ts  # XSS protection
│       ├── prisma/           # Prisma service
│       ├── auth/             # Authentication module (JWT, rate limiting)
│       │   ├── auth.module.ts
│       │   ├── auth.controller.ts
│       │   ├── auth.service.ts
│       │   ├── jwt.strategy.ts        # Token version validation
│       │   ├── jwt-auth.guard.ts
│       │   ├── roles.decorator.ts
│       │   └── roles.guard.ts
│       ├── users/            # Users module (admin stats, departments)
│       │   ├── users.module.ts
│       │   ├── users.controller.ts
│       │   └── users.service.ts
│       ├── issues/           # Issues module (full lifecycle)
│       │   ├── issues.module.ts
│       │   ├── issues.controller.ts
│       │   ├── issues.service.ts
│       │   └── impact.utils.ts
│       └── notifications/    # Notifications module
│           ├── notifications.module.ts
│           ├── notifications.controller.ts
│           └── notifications.service.ts
│
└── frontend/                 # 🎨 Next.js client (port 3000)
    ├── package.json
    └── src/
        ├── app/              # App Router (role-based layouts)
        │   ├── layout.tsx
        │   ├── globals.css
        │   ├── page.tsx      # Landing page
        │   ├── login/
        │   ├── register/
        │   ├── student/      # Student dashboard, issues, reports, notifications
        │   ├── department/   # Staff dashboard, assigned issues, analytics
        │   └── admin/        # Admin dashboard, users, departments, analytics
        ├── components/
        │   ├── providers.tsx
        │   ├── auth/
        │   ├── dashboard/
        │   ├── issues/
        │   ├── layout/       # Role-based sidebars + topbar
        │   └── ui/           # shadcn/ui components
        └── lib/
            ├── utils.ts
            ├── design-system.ts
            └── use-auth-token.ts
```

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **pnpm** ≥ 9 (`npm install -g pnpm`)
- A **PostgreSQL** database (we use [Neon](https://neon.tech) for cloud hosting, or Docker locally)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-username/smart-campus.git
cd smart-campus

# 2. Install dependencies
pnpm install

# 3. Approve build scripts (first time only)
pnpm approve-builds

# 4. Set up environment variables
cp backend/.env.example backend/.env
# Edit backend/.env with your database URL and JWT secret

# 5. Push database schema to PostgreSQL
cd backend
npx prisma db push
npx prisma generate

# 6. Seed dev data (optional)
npx prisma db seed
cd ..

# 7. Start development servers (frontend + backend)
pnpm run dev
```

The app will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Swagger Docs**: http://localhost:3001/api/docs

---

## Environment Variables

Create a `backend/.env` file:

```env
# Database (Neon PostgreSQL or local Docker)
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"

# Server
PORT=3001

# Authentication (change this in production!)
JWT_SECRET="your-secret-key-here"

# Frontend URL for CORS (optional, defaults to allow-all in dev)
FRONTEND_URL="http://localhost:3000"
```

> ⚠️ **Never commit `.env` to version control.** It is already in `.gitignore`.

---

## Database Schema

The Prisma schema defines the following models:

### Entity Relationship Diagram

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│     User     │────▶│    Issue      │◀────│  Department  │
│              │     │              │     │              │
│ id (uuid)    │     │ id (uuid)    │     │ id (uuid)    │
│ email        │     │ title        │     │ name         │
│ password     │     │ description  │     └──────────────┘
│ name         │     │ category     │
│ role         │     │ status       │     ┌──────────────┐
│ departmentId │     │ priority     │     │  WorkLog     │
│ isManager    │     │ location     │     │              │
│ tokenVersion │     │ imageUrl?    │     │ message      │
│ 2FA enabled  │     │ afterImageUrl│     │ staffId      │
│ createdAt    │     │ internalNotes│     │ issueId      │
│ updatedAt    │     │ rating       │     └──────────────┘
└──────┬───────┘     │ resolutionFeedback     ┌──────────────┐
       │             │ affectedStudentsCount  │ Notification │
       │             │ supportVotesCount      │              │
       ▼             │ impactLevel            │ userId       │
┌──────────────┐     │ authorId               │ message      │
│ LoginHistory │     │ assignedDeptId         │ issueId?     │
│              │     │ assignedStaffId        │ read         │
│ ipAddress    │     │ createdAt              │ createdAt    │
│ userAgent    │     │ updatedAt              └──────────────┘
└──────────────┘     └──────┬───────┘
       │                   │
       │             ┌──────────────┐
       │             │  Upvote      │
       │             │              │
       │             │ userId       │
       │             │ issueId      │
       │             └──────────────┘
       │
       ▼
┌──────────────┐
│ IssueImpact  │
│              │
│ studentId    │
│ issueId      │
│ building     │
│ floor        │
└──────────────┘
```

### Enums

| Enum            | Values                                                              |
| --------------- | ------------------------------------------------------------------- |
| `Role`          | `STUDENT`, `ADMIN`, `STAFF`                                         |
| `Priority`      | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`                                 |
| `ImpactLevel`   | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`                               |
| `IssueCategory` | `DORMITORY`, `WATER`, `ELECTRICITY`, `CLASSROOM`, `CAFETERIA`, `ENVIRONMENT`, `SECURITY` |
| `IssueStatus`   | `REPORTED`, `ASSIGNED`, `IN_PROGRESS`, `VERIFICATION`, `RESOLVED`, `REJECTED` |

---

## API Reference

Base URL: `http://localhost:3001`

All authenticated endpoints require `Authorization: Bearer <token>`.

### Authentication

| Method | Endpoint                | Auth   | Rate Limit | Description              |
| ------ | ----------------------- | ------ | ---------- | ------------------------ |
| POST   | `/api/auth/register`    | ❌ No  | 5/min      | Register a new user      |
| POST   | `/api/auth/login`       | ❌ No  | 5/min      | Login and get JWT token  |
| GET    | `/api/auth/profile`     | ✅ JWT | —          | Get current user profile |
| PATCH  | `/api/auth/profile`     | ✅ JWT | —          | Update profile           |
| POST   | `/api/auth/change-password` | ✅ JWT | —      | Change password          |
| GET    | `/api/auth/security-info`   | ✅ JWT | —      | Security audit (login history, 2FA, active sessions) |
| POST   | `/api/auth/toggle-2fa`      | ✅ JWT | —      | Toggle 2FA               |
| POST   | `/api/auth/logout-all-devices` | ✅ JWT | —   | Invalidate all sessions  |
| GET    | `/api/auth/departments`     | ✅ JWT | —      | List all departments     |

### Issues

| Method | Endpoint                          | Auth   | Role        | Description                          |
| ------ | --------------------------------- | ------ | ----------- | ------------------------------------ |
| POST   | `/api/issues`                     | ✅ JWT | Student/Staff | Create a new issue               |
| POST   | `/api/issues/upload`              | ✅ JWT | Student/Staff | Upload evidence photos/videos      |
| GET    | `/api/issues`                     | ✅ JWT | Any         | List all issues (role-filtered)      |
| GET    | `/api/issues/:id`                 | ✅ JWT | Any         | Get issue details                    |
| GET    | `/api/issues/:id/impact`          | ✅ JWT | Any         | Impact summary (affected count, votes) |
| GET    | `/api/issues/:id/affected-breakdown` | ✅ JWT | Any      | Location breakdown of affected students |
| POST   | `/api/issues/:id/affected`        | ✅ JWT | Student     | Mark self as affected                |
| DELETE | `/api/issues/:id/affected`        | ✅ JWT | Student     | Remove affected status               |
| POST   | `/api/issues/:id/upvote`          | ✅ JWT | Any         | Toggle upvote                        |
| POST   | `/api/issues/:id/verify`          | ✅ JWT | Student     | Verify resolution (approve/reject)   |
| PATCH  | `/api/issues/:id`               | ✅ JWT | Admin/Staff | Update issue (assign, priority, etc.) |
| PATCH  | `/api/issues/:id/status`          | ✅ JWT | Staff       | Update status with validation        |
| POST   | `/api/issues/:id/work-logs`       | ✅ JWT | Staff       | Add work log entry                   |
| GET    | `/api/issues/:id/work-logs`       | ✅ JWT | Any         | Get work logs for an issue           |
| POST   | `/api/issues/:id/after-photo`     | ✅ JWT | Staff       | Upload completion photo              |
| GET    | `/api/issues/department/stats`      | ✅ JWT | Staff       | Department KPI statistics            |
| GET    | `/api/issues/department/analytics`  | ✅ JWT | Staff/Admin | Department analytics + scoreboard  |
| DELETE | `/api/issues/:id`                 | ✅ JWT | Admin       | Delete an issue                      |

### Users (Admin)

| Method | Endpoint                | Auth   | Role  | Description                    |
| ------ | ----------------------- | ------ | ----- | ------------------------------ |
| GET    | `/api/users`            | ✅ JWT | Admin | List all users                 |
| PATCH  | `/api/users/:id`        | ✅ JWT | Admin | Update user role/department    |
| GET    | `/api/users/admin/stats`| ✅ JWT | Admin | Platform-wide statistics       |
| GET    | `/api/users/department-staff` | ✅ JWT | Staff | List staff in department  |
| POST   | `/api/users/departments` | ✅ JWT | Admin | Create department             |
| DELETE | `/api/users/departments/:id` | ✅ JWT | Admin | Delete department         |

### Notifications

| Method | Endpoint                       | Auth   | Role  | Description              |
| ------ | ------------------------------ | ------ | ----- | ------------------------ |
| GET    | `/api/notifications`           | ✅ JWT | Any   | Get my notifications     |
| POST   | `/api/notifications/:id/read`    | ✅ JWT | Any   | Mark as read             |
| POST   | `/api/notifications/announcement`| ✅ JWT | Admin | Send global announcement |

---

## UI Design System

### Color Palette

| Purpose              | Light Mode    | Dark Mode     |
| -------------------- | ------------- | ------------- |
| **Primary (Trust)**  | `#2563EB`     | `#3B82F6`     |
| **Primary Hover**    | `#1D4ED8`     | `#2563EB`     |
| **Success**          | `#16A34A`     | `#4ADE80`     |
| **Warning**          | `#F59E0B`     | `#FBBF24`     |
| **Danger**           | `#EF4444`     | `#FCA5A5`     |
| **Background**       | `#F8FAFC`     | `#0F172A`     |
| **Card**             | `#FFFFFF`     | `#111827`     |
| **Text**             | `#0F172A`     | `#E2E8F0`     |
| **Muted Text**       | `#94A3B8`     | `#94A3B8`     |
| **Border**           | `#E2E8F0`     | `#1E293B`     |

### Status Badges

| Status        | Style               |
| ------------- | -------------------- |
| 🔵 Reported   | Blue pill            |
| 🟡 Assigned     | Amber pill          |
| 🟠 In Progress | Orange pill          |
| 🟣 Verification | Purple pill         |
| 🟢 Resolved   | Green pill           |
| ⚫ Rejected    | Gray pill            |

### Priority Badges

| Priority  | Style              |
| --------- | -------------------- |
| 🔴 Critical | Red pill           |
| 🟠 High    | Orange pill          |
| 🟡 Medium  | Amber pill           |
| 🟢 Low     | Green pill           |

### Typography

- **Font**: Inter + JetBrains Mono (via `next/font/google`)
- **H1**: 28–32px, font-weight 800
- **H2**: 20–24px, font-weight 700
- **Body**: 14–16px, font-weight 400
- **Small/Muted**: 12–13px, font-weight 500

---

## Pages & Routes

### Public

| Route       | Page              | Auth   | Description                        |
| ----------- | ----------------- | ------ | ---------------------------------- |
| `/`         | Landing Page      | ❌ No  | Public marketing page              |
| `/login`    | Login             | ❌ No  | Email + password sign in           |
| `/register` | Register          | ❌ No  | Create a new account               |

### Student

| Route                        | Page                  | Auth   | Description                        |
| ---------------------------- | --------------------- | ------ | ---------------------------------- |
| `/student/dashboard`         | Dashboard             | ✅ Yes | KPI cards + issue list             |
| `/student/issues`            | All Issues            | ✅ Yes | Filterable list of all issues      |
| `/student/issues/:id`        | Issue Detail          | ✅ Yes | View issue, upvote, mark affected  |
| `/student/my-reports`        | My Reports            | ✅ Yes | Issues created by current user     |
| `/student/notifications`     | Notifications         | ✅ Yes | Status update alerts               |
| `/student/report-issue`      | Report Issue          | ✅ Yes | Create a new issue report          |
| `/student/profile`           | Profile               | ✅ Yes | Account settings                   |

### Staff / Department

| Route                              | Page              | Auth   | Description                        |
| ---------------------------------- | ----------------- | ------ | ---------------------------------- |
| `/department/dashboard`            | Dashboard         | ✅ Yes | Staff KPIs + assigned issues       |
| `/department/assigned-issues`      | Assigned Issues   | ✅ Yes | Manage assigned issues             |
| `/department/issues/:id`           | Issue Detail      | ✅ Yes | Update status, add work logs       |
| `/department/analytics`            | Analytics         | ✅ Yes | Department performance metrics     |
| `/department/notifications`        | Notifications     | ✅ Yes | Department alerts                |
| `/department/profile`              | Profile           | ✅ Yes | Account settings                   |

### Admin

| Route                              | Page              | Auth   | Description                        |
| ---------------------------------- | ----------------- | ------ | ---------------------------------- |
| `/admin/dashboard`                 | Admin Dashboard   | ✅ Admin | Platform stats, recent activity  |
| `/admin/analytics`                 | Analytics         | ✅ Admin | Global KPIs + department scoreboard |
| `/admin/announcements`             | Announcements     | ✅ Admin | Send global notifications          |
| `/admin/assignments`               | Assignments       | ✅ Admin | Route issues to departments/staff  |
| `/admin/departments`               | Departments       | ✅ Admin | Manage departments                 |
| `/admin/departments/:id`           | Department Detail | ✅ Admin | View department staff & issues     |
| `/admin/issues`                    | All Issues        | ✅ Admin | Full issue list                    |
| `/admin/users`                     | Users             | ✅ Admin | Manage users, roles, departments   |
| `/admin/settings`                  | Settings          | ✅ Admin | System settings                    |
| `/admin/notifications`             | Notifications     | ✅ Admin | Admin alerts                     |
| `/admin/profile`                   | Profile           | ✅ Admin | Account settings                 |

---

## Features

### ✅ Implemented

- [x] User registration & login with JWT
- [x] Password hashing with bcrypt
- [x] JWT token versioning (invalidate all sessions via `logoutAllDevices`)
- [x] Role-based access control (Student / Staff / Admin)
- [x] Issue CRUD with full lifecycle (Reported → Assigned → In Progress → Verification → Resolved / Rejected)
- [x] Automatic department routing based on issue category
- [x] Status transition validation (no skipping stages)
- [x] Issue categorization (7 categories)
- [x] Priority levels (Low → Critical)
- [x] Impact level calculation based on affected students
- [x] Location tagging with building/floor breakdown
- [x] Image upload + after/completion photo upload
- [x] Upvoting system with toggle support
- [x] Mark-as-affected system (students report impact)
- [x] Work logs (staff audit trail)
- [x] Verification flow (students verify resolution + rating/feedback)
- [x] KPI dashboard (Total, Pending, In Progress, Resolved, Critical)
- [x] Department analytics (resolution time, satisfaction score, staff scoreboard)
- [x] Admin platform statistics (department oversight, health metrics, recent activity)
- [x] Notifications system (status updates, department routing, global announcements)
- [x] Login history tracking (IP, user agent, active sessions)
- [x] 2FA toggle support (infrastructure ready)
- [x] Dark mode (default for students)
- [x] Role-based sidebar layouts (Student / Staff / Admin)
- [x] Responsive design
- [x] Swagger API documentation
- [x] Shared Zod validation schemas
- [x] pnpm monorepo with single `pnpm run dev` command
- [x] Rate limiting (5 req/min on auth, 20 req/10s default)
- [x] XSS input sanitization on all body inputs
- [x] Database seeding script for dev data

### 🔜 Planned

- [ ] Real-time notifications (WebSocket / SSE)
- [ ] Email notifications (SendGrid / Resend)
- [ ] Issue comments & discussion threads
- [ ] Analytics dashboard charts (visual graphs)
- [ ] File attachment previews
- [ ] Bulk issue operations
- [ ] Advanced search & filtering
- [ ] Mobile app (React Native / Expo)

---

## Development Scripts

Run from the project root:

| Command                  | Description                                    |
| ------------------------ | ---------------------------------------------- |
| `pnpm run dev`           | Start both frontend & backend concurrently     |
| `pnpm run dev:frontend`  | Start only the Next.js frontend                |
| `pnpm run dev:backend`   | Start only the NestJS backend                  |
| `pnpm run build:frontend`| Build the frontend for production              |
| `pnpm run build:backend` | Build the backend for production               |

### Database Commands

Run from the `backend/` directory:

| Command                       | Description                          |
| ----------------------------- | ------------------------------------ |
| `npx prisma db push`          | Push schema changes to the database  |
| `npx prisma generate`         | Regenerate the Prisma Client         |
| `npx prisma studio`           | Open Prisma Studio (DB browser)      |
| `npx prisma migrate dev`      | Create a migration                   |
| `npx prisma db seed`          | Run dev seed script                  |

---

## Deployment

### Frontend (Vercel)

```bash
# Build
pnpm --filter frontend build

# Deploy to Vercel
vercel --prod
```

### Backend (Railway / Render)

```bash
# Build
pnpm --filter backend build

# Start production server
pnpm --filter backend start:prod
```

### Database

The project uses [Neon](https://neon.tech) for serverless PostgreSQL. No database server management required. For local development, Docker Compose is included:

```bash
docker-compose up -d
# Then set DATABASE_URL=postgresql://admin:password@localhost:5432/smart_campus
```

---

## Security Notes

- **JWT Secret**: Use a strong random secret in production (`openssl rand -base64 32`)
- **Token Versioning**: `logoutAllDevices` bumps `tokenVersion` in the DB; existing JWTs are immediately invalidated
- **Rate Limiting**: Auth endpoints are limited to 5 requests/minute; all others to 20/10s
- **XSS Protection**: All string inputs are HTML-escaped before reaching the database
- **CORS**: In production, set `FRONTEND_URL` to restrict CORS origins
- **Passwords**: Hashed with bcrypt (cost factor 10)

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/voting-system`)
3. Commit your changes (`git commit -m "Add voting system"`)
4. Push to the branch (`git push origin feature/voting-system`)
5. Open a Pull Request

---

## License

This project is **UNLICENSED** — private university project.

---

<div align="center">
  <sub>Built with ❤️ for a smarter campus</sub>
</div>
