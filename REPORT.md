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
# Daily Report

## Area inspected
Admin Dashboard Page (`src/app/admin/dashboard/page.tsx`) and Dashboard Components (`src/features/dashboard/components`)

## Problems found
1. The `AdminDashboardPage` was a "God Component", exceeding 300 lines of code. It mixed data fetching, data formatting, logic for deriving UI state, and presentational logic in one massive component file.
2. A duplicate widget component existed: `DepartmentSummaryWidget.tsx` and `DepartmentWorkloadWidget.tsx` were exactly the same except one used inline types and the other was slightly cleaner with an interface.

## Changes made
1. Created `useAdminDashboard` hook in `src/features/dashboard/hooks/use-admin-dashboard.ts` to encapsulate complex state and data-fetching.
2. Refactored `AdminDashboardPage` (`src/app/admin/dashboard/page.tsx`) to use the newly created hook, significantly reducing its size and responsibilities to only UI presentation.
3. Removed `impactSortBy` dependency from the data-fetching hook, preventing unnecessary API queries when the user triggers client-side re-sorting.
4. Removed the redundant `DepartmentSummaryWidget.tsx` file and migrated references over to the pre-existing, typed `DepartmentWorkloadWidget`.

## Architecture improvements
- **MVC Adherence:** Moved business/fetching rules out of the View layer (Page component) into a dedicated hook (Controller equivalent in Next.js).
- **Reduced Component Size:** Significantly slimmed down the God component.
- **De-duplication:** Eliminated duplicated component logic for `DepartmentSummaryWidget`.

## UI/UX improvements
No direct cosmetic UI/UX changes were made, but the code structure enables faster future iterations for the admin dashboard.

## Performance improvements
Removed `impactSortBy` from `useQuery` dependencies. The previous implementation re-fetched the data from `/api/dashboard/admin` every time a client-side sort criteria was updated.

## Tests / verification
lint: PASS
typecheck: PASS
tests: PASS
build: PASS

## Remaining issues
No critical blocking issues within `AdminDashboardPage` left.

## Recommended next area
Refactor the issue details page, specifically `src/features/issues/components/detail/IssueDetail.tsx` for similarly complex inline logic and missing composition.
