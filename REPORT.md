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
