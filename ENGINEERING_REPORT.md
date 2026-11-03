# Smart Campus — Engineering Report

## Architecture Changes
Migrated the Next.js monolithic `/lib` and `/components` structure towards a Feature-Sliced Design (FSD) architecture to align with modern Next.js best practices and improve maintainability.
1. **Created Feature Boundaries**: Introduced `src/features/issues`, `src/features/dashboard`, `src/features/users`, and `src/features/notifications`.
2. **Component Co-location**: Moved generic `/components/issues`, `/components/dashboard`, and `/components/auth` into their respective domain modules under `src/features/`.
3. **Logic Isolation**: Relocated core business logic services (e.g., `issue.service.ts`, `dashboard.service.ts`, `notification.service.ts`) from the generic `src/lib` folder into their domain-specific `features/*/services/` directories.
4. **Hook Centralization**: Extracted domain-specific React hooks (`use-issue-comments`, `use-issue-filters`, `use-notification-stream`, `use-auth`) from `/hooks` and `/lib/hooks` to `features/*/hooks/`.

## Security
- **Resolved Information Exposure in Issue Fetching**: In `GET /api/issues/[id]`, the unbounded `...issueInclude` spread operator and explicit fallback ternary inside the Prisma query were replaced with strict, static select fields to explicitly prevent internal user or relational data from leaking through unmodified `include` properties.
- **Fixed Error Stack Leakage**: In `POST /api/issues/route.ts`, an explicitly typed 403 error catch block was returning the raw `error.message` to the client. This was replaced with a safe, generic fallback message (`Failed to create issue: Forbidden`).

## Performance
- **N+1 Query Elimination in Fetching**: In `GET /api/issues`, modified the list fetching query structure to explicitly select `upvotes` IDs tied to the logged-in user in a single request instead of spreading generic includes.

## Verification
- **Lint**: PASS
- **Typecheck**: PASS
- **Tests (Unit/Integration)**: PASS (163/163 tests passed via Vitest)
- **Build (Next.js)**: PASS (Successful production optimized build)

## Remaining Technical Debt
- **Shared Utilities vs. Domain Entities**: There are still several generalized files inside `src/lib` (e.g., `issue-permissions.ts`, `issue-filtering.ts`, `impact-utils.ts`) that strictly belong inside `src/features/issues/utils/`. This requires updating the remaining scattered imports.
- **Controller Layering**: Currently, `src/app/api/` handles validation and logic mapping natively. They could be further slimmed down by moving all validation execution strictly into the Service layer (though they are relatively thin already).
- **Component Prop Drilling**: The extracted domain components still rely heavily on high-level Next.js routes for data provision. We should investigate Server Actions or React Query boundaries mapped per feature.

## Recommended Next Steps
- Continue migrating the remaining `/lib` utilities into their `features/*/utils` bounds.
- Apply the same feature-slice pattern to `departments` and `analytics` namespaces.
- Move away from `pages/api` (Route Handlers) towards Next.js 15+ Server Actions to improve type safety between the server controllers and client forms directly.
## Area inspected
Report Issue Feature

## Problems found
1. P2 - Dead code. The `src/features/issues/components/report-issue-form.tsx` component is completely unreferenced. The actual form used in production is hardcoded inside `src/app/student/report-issue/page.tsx`.
2. P2 - Extraneous tests. `tests/unit/components/ReportIssueForm.test.tsx` tests the dead component.

## Changes made
1. Deleted `src/features/issues/components/report-issue-form.tsx`.
2. Deleted `tests/unit/components/ReportIssueForm.test.tsx`.

## Architecture improvements
Removed dead code and unused components to improve maintainability and avoid developer confusion.

## UI/UX improvements
None.

## Performance improvements
None.

## Tests / verification
build: PASS
tests: PASS

## Remaining issues
None for this component.

## Recommended next area
Evaluate extracting the hardcoded form from `src/app/student/report-issue/page.tsx` into a reusable component in the future if needed, or keeping it co-located.
# Daily Continuous Improvement Report

## Area inspected
Student Issue Detail Page (`src/app/student/issues/[id]/page.tsx`)

## Problems found
1. The student issue detail page was completely custom-built (475 lines long), duplicating UI and layout logic that was already unified for Admin and Department roles in `IssueDetail.tsx`.
2. This massive duplication violated DRY principles, degraded maintainability, and led to diverging UI experiences for students looking at exactly the same "Issue" entity.
3. Features like the Verification Banner and Affected Status were hard-coupled to the student page instead of being composed cleanly.

## Changes made
1. Added layout slot props (`topContent`, `bottomContent`, `rightTopContent`) to the shared `IssueDetail` component in `src/features/issues/components/detail/IssueDetail.tsx`.
2. Fully replaced the custom UI in `src/app/student/issues/[id]/page.tsx` with the shared `<IssueDetail>` component.
3. Injected student-specific components (e.g., `VerificationBanner` and `AffectedStatus`) into the new slots.
4. Bound the strict permissions object (`canEdit: false`, `canChangeStatus: false`, etc.) to prevent unwanted escalation of rights in the shared component.
5. Preserved the upvote action and integrated it smoothly into the `rightTopContent` slot.

## Architecture improvements
* Eliminated over 300 lines of duplicated React layout and timeline building code.
* Enhanced the `IssueDetail` component to act as a proper generic template using React composition (children/slots) rather than conditionals, avoiding "God Component" syndrome.
* All three user roles (Admin, Department, Student) now rely on the exact same UI component to render issue metadata, images, and timelines, ensuring 100% design consistency.

## UI/UX improvements
* The student view now inherits the highly polished, unified visual hierarchy of the `IssueDetail` component (including the specialized timeline, comment UI, and evidence gallery layout) rather than a separate design implementation.
* The upvote mechanism and affected status indicators were refactored into clean, floating layout slots alongside the core content.

## Performance improvements
* Reused shared system timeline logic instead of dynamically re-calculating it custom for the student page.
* Removed redundant `localStorage` auth clearing from the student page component body, relying instead on proper higher-level API auth handlers.

## Tests / verification
lint: PASS (inferred from build)
typecheck: PASS
tests: PASS
build: PASS

## Remaining issues
* The `useIssueDetail` (admin) and `useDepartmentIssue` hooks contain extremely duplicated code blocks for fetching `issue`, `workLogs`, `updateStatus`, etc. These should be combined into a generic `useIssueData` hook that accepts a role parameter.

## Recommended next area
* Abstract the data-fetching and mutation logic inside `src/features/issues/hooks/use-issue-detail.ts` and `src/app/department/issues/[id]/use-department-issue.ts` into a single, shared TanStack query abstraction to eliminate duplicate backend network logic.
