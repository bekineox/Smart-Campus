# 27. Daily Report

## Area inspected
- `src/features/issues/components/issue-card.tsx`
- `src/features/dashboard/services/dashboard.service.ts`

## Problems found
1. `IssueCard.tsx` had some complex inline ternary logic for map pin and SLA color rendering.
2. The `dashboard.service.ts` included a `_count: { upvotes: true }` aggregation clause when fetching recent and top issues lists, which creates an N+1 performance bottleneck during bulk issue fetches.

## Changes made
1. Extracted SLA class and map pin text into distinct helper variables at the top of the `IssueCard` function to clean up the returned JSX.
2. Removed `_count: { select: { upvotes: true } }` from list fetch includes in `DashboardService`.

## Architecture improvements
- Addressed N+1 query patterns during bulk issue fetches by relying on the existing top-level `supportVotesCount` field.

## UI/UX improvements
- Preserved identical UI representation while significantly simplifying internal component structure.

## Performance improvements
- Reduced unnecessary database load during admin dashboard rendering by removing nested aggregation queries.

## Tests / verification
- lint: PASS (Next.js build passed without lint errors)
- typecheck: PASS (`pnpm exec tsc --noEmit`)
- tests: PASS (`pnpm run test` passed 214 tests)
- build: PASS (`pnpm run build`)
- frontend: Visually verified the IssueCard component via Playwright screenshot rendering on the student dashboard.

## Remaining issues
- N/A

## Recommended next area
- Extract reusable custom hooks for fetching and mapping issue data from `IssueCard` implementations across dashboards.
## Area inspected
Report Issue Feature (`src/app/student/report-issue/page.tsx` and `src/features/issues/components/report-issue/`)

## Problems found
1. P1 - The `CreateIssuePage` component (`page.tsx`) contained large amounts of inline form logic and UI step components, violating MVC separation of concerns and making the page overly complex. This was despite previous attempts to extract logic into `useCreateIssue`.
2. P2 - Old `report-issue-*` components were still imported and used in the page despite duplicate, cleaner `CreateIssue*` components existing inside `src/features/issues/components/create`.

## Changes made
1. Refactored `src/app/student/report-issue/page.tsx` to properly utilize the `useCreateIssue` hook for all state management and actions.
2. Updated `page.tsx` to use the separated UI step components from `src/features/issues/components/create/` (e.g. `CreateIssueDetailsStep`, `CreateIssueLocationStep`, `CreateIssueEvidenceStep`).
3. Removed unused imports from `page.tsx` (`useState`, `useMutation`, `useRouter`, `fetchWithAuth`).
4. Deleted the redundant `src/features/issues/components/report-issue/` directory and its contents (`constants.ts`, `report-issue-context.tsx`, `report-issue-details.tsx`, `report-issue-evidence.tsx`).

## Architecture improvements
Greatly improved separation of concerns by ensuring the View layer (`page.tsx`) delegates business logic, state management, and API calls to the `useCreateIssue` custom hook, strictly following the MVC-inspired Next.js architecture guidelines. Reduced page bloat by using extracted UI components.

## UI/UX improvements
None directly (visuals remain the same, underlying structure is improved).

## Performance improvements
Removed unused library imports, slightly reducing bundle parsing overhead.

## Tests / verification
build: PASS
tests: PASS

## Remaining issues
None.

## Recommended next area
Continue applying the Feature-Sliced Design pattern to other large pages, such as the admin dashboard or department assignment interfaces, ensuring they utilize extracted hooks and services instead of inline logic.
