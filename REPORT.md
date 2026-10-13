## Area inspected
Dashboard components, API performance, and Issue Cards

## Problems found
1. The `DashboardService.getStudentOverview` and `DashboardService.getDepartmentAnalytics` were executing redundant Prisma count queries resulting in an N+1 pattern that increased database load.
2. The `IssueCard` used an `<article>` HTML tag as a clickable interactive element, which is bad for semantic HTML and accessibility.

## Changes made
1. Refactored `DashboardService.getStudentOverview` to combine `openIssues` and `resolvedIssues` queries into a single `prisma.issue.groupBy` with `_count: { _all: true }`.
2. Optimized `DashboardService.getDepartmentAnalytics` to remove redundant `_all: true` aggregation for counts and derive the total resolved issues from the returned dates array length directly.
3. Changed `IssueCard` in `src/features/issues/components/issue-card.tsx` to conditionally render a `<button type="button">` if an `onClick` handler is passed, improving accessibility and fulfilling semantic HTML standards.

## Architecture improvements
Optimized DB roundtrips within Next.js backend services.

## UI/UX improvements
No visual regressions, maintained design consistency while improving underlying semantic elements.

## Performance improvements
Consolidated database query aggregations for dashboard fetching.

## Tests / verification
lint: PASS
typecheck: PASS
tests: PASS
build: PASS

## Remaining issues
None regarding these optimizations.

## Recommended next area
Refining issue filtering logic in API layer.
