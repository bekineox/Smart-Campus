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

---

## Project Structure

```
Smart Campus/
├── package.json              # Root workspace config & scripts
├── pnpm-workspace.yaml       # pnpm workspace definition
├── docker-compose.yml        # (optional) Docker config
│
├── shared/                   # 📦 Shared package (@smart-campus/shared)
│   ├── package.json
│   └── src/
│       └── index.ts          # Zod schemas, DTOs, enums
│
├── backend/                  # 🔧 NestJS API server (port 3001)
│   ├── package.json
│   ├── .env                  # Environment variables
│   ├── prisma/
│   │   └── schema.prisma     # Database schema
│   └── src/
│       ├── main.ts           # App entry point + Swagger
│       ├── app.module.ts     # Root module
│       ├── prisma/           # Prisma service
│       ├── auth/             # Authentication module
│       │   ├── auth.module.ts
│       │   ├── auth.controller.ts
│       │   ├── auth.service.ts
│       │   ├── jwt.strategy.ts
│       │   └── jwt-auth.guard.ts
│       ├── users/            # Users module
│       │   ├── users.module.ts
│       │   └── users.service.ts
│       └── issues/           # Issues module
│           ├── issues.module.ts
│           ├── issues.controller.ts
│           └── issues.service.ts
│
└── frontend/                 # 🎨 Next.js client (port 3000)
    ├── package.json
    └── src/
        ├── app/
        │   ├── layout.tsx          # Root layout (Inter font, dark mode)
        │   ├── globals.css         # Design system tokens
        │   ├── page.tsx            # Landing page
        │   ├── login/page.tsx      # Login page
        │   ├── register/page.tsx   # Register page
        │   ├── dashboard/
        │   │   ├── layout.tsx      # Dashboard layout (sidebar)
        │   │   └── page.tsx        # Dashboard with KPIs + issue list
        │   └── issues/
        │       └── new/page.tsx    # Report issue form
        ├── components/
        │   ├── providers.tsx       # React Query provider
        │   ├── layout/
        │   │   ├── sidebar.tsx     # Sidebar navigation
        │   │   └── topbar.tsx      # Top bar (search + notifications)
        │   └── ui/                 # shadcn/ui components
        │       ├── button.tsx
        │       ├── card.tsx
        │       ├── input.tsx
        │       ├── label.tsx
        │       ├── badge.tsx
        │       ├── select.tsx
        │       └── textarea.tsx
        └── lib/
            └── utils.ts            # cn() utility
```

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **pnpm** ≥ 9 (`npm install -g pnpm`)
- A **PostgreSQL** database (we use [Neon](https://neon.tech) for cloud hosting)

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
cd ..

# 6. Start development servers (frontend + backend)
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
# Database (Neon PostgreSQL)
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"

# Server
PORT=3001

# Authentication
JWT_SECRET="your-secret-key-here"
```

> ⚠️ **Never commit `.env` to version control.** Add it to `.gitignore`.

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
│ role         │     │ status       │
│ createdAt    │     │ priority     │
│ updatedAt    │     │ location     │
└──────┬───────┘     │ imageUrl?    │
       │             │ authorId     │
       │             │ createdAt    │
       ▼             │ updatedAt    │
┌──────────────┐     └──────┬───────┘
│   Upvote     │◀───────────┘
│              │
│ userId       │     ┌──────────────┐
│ issueId      │     │ Notification │
└──────────────┘     │              │
                     │ userId       │
                     │ message      │
                     │ read         │
                     │ createdAt    │
                     └──────────────┘
```

### Enums

| Enum            | Values                                                              |
| --------------- | ------------------------------------------------------------------- |
| `Role`          | `STUDENT`, `ADMIN`, `STAFF`                                         |
| `Priority`      | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`                                 |
| `IssueCategory` | `DORMITORY`, `WATER`, `ELECTRICITY`, `CLASSROOM`, `CAFETERIA`, `ENVIRONMENT`, `SECURITY` |
| `IssueStatus`   | `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`                         |

---

## API Reference

Base URL: `http://localhost:3001`

### Authentication

| Method | Endpoint              | Auth   | Description              |
| ------ | --------------------- | ------ | ------------------------ |
| POST   | `/api/auth/register`  | ❌ No  | Register a new user      |
| POST   | `/api/auth/login`     | ❌ No  | Login and get JWT token  |
| GET    | `/api/auth/profile`   | ✅ JWT | Get current user profile |

#### POST `/api/auth/register`

```json
// Request
{
  "name": "John Doe",
  "email": "john@university.edu",
  "password": "securepassword123"
}

// Response 201
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "email": "john@university.edu",
    "name": "John Doe",
    "role": "STUDENT"
  }
}
```

#### POST `/api/auth/login`

```json
// Request
{
  "email": "john@university.edu",
  "password": "securepassword123"
}

// Response 200
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "id": "uuid", "email": "...", "name": "...", "role": "STUDENT" }
}
```

### Issues

All issue endpoints require a valid JWT token in the `Authorization: Bearer <token>` header.

| Method | Endpoint            | Auth   | Description             |
| ------ | ------------------- | ------ | ----------------------- |
| POST   | `/api/issues`       | ✅ JWT | Create a new issue      |
| GET    | `/api/issues`       | ✅ JWT | Get all issues          |
| GET    | `/api/issues/:id`   | ✅ JWT | Get issue by ID         |
| PATCH  | `/api/issues/:id`   | ✅ JWT | Update issue            |
| DELETE | `/api/issues/:id`   | ✅ JWT | Delete issue            |

#### POST `/api/issues`

```json
// Request
{
  "title": "Broken AC in Library Room 3",
  "description": "The air conditioning unit has been making loud noises and not cooling.",
  "category": "CLASSROOM",
  "priority": "HIGH",
  "location": "Main Library, 3rd Floor, Room 301",
  "imageUrl": "https://example.com/photo.jpg"  // optional
}

// Response 201
{
  "id": "uuid",
  "title": "Broken AC in Library Room 3",
  "description": "...",
  "category": "CLASSROOM",
  "status": "OPEN",
  "priority": "HIGH",
  "location": "Main Library, 3rd Floor, Room 301",
  "authorId": "uuid",
  "author": { "name": "John Doe", "email": "john@university.edu" },
  "createdAt": "2026-06-15T12:00:00.000Z",
  "updatedAt": "2026-06-15T12:00:00.000Z"
}
```

#### PATCH `/api/issues/:id`

```json
// Request (any combination)
{
  "status": "IN_PROGRESS",
  "priority": "CRITICAL"
}
```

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
| 🔵 Open       | Blue pill            |
| 🟡 In Progress | Amber pill          |
| 🟢 Resolved   | Green pill           |
| ⚫ Closed      | Gray pill            |

### Priority Badges

| Priority  | Style              |
| --------- | -------------------- |
| 🔴 Critical | Red pill           |
| 🟠 High    | Orange pill          |
| 🟡 Medium  | Amber pill           |
| 🟢 Low     | Green pill           |

### Typography

- **Font**: Inter (loaded via `next/font/google`)
- **H1**: 28–32px, font-weight 800
- **H2**: 20–24px, font-weight 700
- **Body**: 14–16px, font-weight 400
- **Small/Muted**: 12–13px, font-weight 500

### Components

All UI components are from [shadcn/ui](https://ui.shadcn.com/):
- `Button`, `Card`, `Input`, `Label`, `Badge`, `Select`, `Textarea`

Layout components:
- `Sidebar` — Fixed left navigation (240px, collapsible)
- `Topbar` — Sticky top bar with search, notifications, profile

---

## Pages & Routes

| Route                 | Page                    | Auth   | Description                        |
| --------------------- | ----------------------- | ------ | ---------------------------------- |
| `/`                   | Landing Page            | ❌ No  | Public marketing page              |
| `/login`              | Login                   | ❌ No  | Email + password sign in           |
| `/register`           | Register                | ❌ No  | Create a new account               |
| `/dashboard`          | Dashboard               | ✅ Yes | KPI cards + issue list             |
| `/dashboard/my-reports` | My Reports            | ✅ Yes | Issues created by current user     |
| `/dashboard/all-issues` | All Issues            | ✅ Yes | Filterable list of all issues      |
| `/dashboard/notifications` | Notifications      | ✅ Yes | Real-time status update alerts     |
| `/dashboard/admin`    | Admin Panel             | ✅ Admin | Manage users, departments, issues |
| `/dashboard/settings` | Settings                | ✅ Yes | Account settings                   |
| `/issues/new`         | Report Issue            | ✅ Yes | Create a new issue report          |

---

## Features

### ✅ Implemented

- [x] User registration & login with JWT
- [x] Password hashing with bcrypt
- [x] Issue CRUD (Create, Read, Update, Delete)
- [x] Issue categorization (7 categories)
- [x] Priority levels (Low → Critical)
- [x] Status tracking (Open → In Progress → Resolved → Closed)
- [x] Location tagging
- [x] Image URL support
- [x] KPI dashboard (Total, Pending, In Progress, Resolved)
- [x] Dark mode (default for students)
- [x] Sidebar dashboard layout
- [x] Responsive design
- [x] Swagger API documentation
- [x] Shared Zod validation schemas
- [x] pnpm monorepo with single `pnpm run dev` command

### 🔜 Planned

- [ ] Upvoting system (👍 thumbs up with count)
- [ ] Real-time notifications (WebSocket / SSE)
- [ ] Filtering by category, priority, status, building
- [ ] My Reports page (user's own issues)
- [ ] Admin panel (manage users, assign departments)
- [ ] Image upload (drag & drop with file storage)
- [ ] Email notifications
- [ ] Role-based access control (Student vs Admin vs Staff)
- [ ] Issue comments & discussion threads
- [ ] Analytics dashboard for administrators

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

The project uses [Neon](https://neon.tech) for serverless PostgreSQL. No database server management required.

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
