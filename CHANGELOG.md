# Changelog

All notable changes to the Smart Campus project will be documented in this file.

## [1.0.0] — 2026-06-15

### 🎉 Initial Release

#### Backend
- **Auth Module**: User registration & login with JWT + bcrypt password hashing
- **Issues Module**: Full CRUD API for campus issues (Create, Read, Update, Delete)
- **Database**: PostgreSQL on Neon with Prisma ORM
  - Models: User, Issue, Upvote, Notification, Department
  - Enums: Role, Priority, IssueCategory, IssueStatus
- **Swagger**: Interactive API docs at `/api/docs`
- **Validation**: Zod schemas shared between frontend & backend

#### Frontend
- **Landing Page**: Hero section, feature grid, CTAs
- **Authentication**: Login & Register pages with form validation
- **Dashboard**: Sidebar layout with KPI cards + issue list
- **Report Form**: Category dropdown, priority selector, location input, image URL
- **Design System**: Trust Blue palette, dark mode, Inter typography, status badges

#### Infrastructure
- **pnpm Workspaces**: Monorepo with `frontend`, `backend`, `shared` packages
- **Single Command**: `pnpm run dev` starts everything concurrently
- **Shared Package**: `@smart-campus/shared` for Zod schemas and TypeScript types

---

## Upcoming

### [1.1.0] — Planned
- Upvoting system
- Real-time notifications
- Issue filtering (category, priority, status)
- My Reports page

### [1.2.0] — Planned
- Admin panel
- Role-based access control
- Department assignment
- Issue comments

### [2.0.0] — Planned
- Image upload (drag & drop)
- Email notifications
- Analytics dashboard
- Mobile-optimized PWA
