1. **Optimize `DashboardService` Prisma queries (Performance / Code Health)**:
   - Edit `src/features/dashboard/services/dashboard.service.ts`.
   - Update `getDepartmentStats` to combine four separate `prisma.issue.count(...)` calls into a single `prisma.issue.groupBy` with `_count: { _all: true }` and `by: ['status']` OR by pulling them into a single `groupBy` with conditional extraction where possible. Actually, because of `updatedAt` differences, a better fix is for `getStudentOverview` which has: `openIssues` (status in OPEN), `resolvedIssues` (status RESOLVED). Replace these with a single `prisma.issue.groupBy({ by: ['status'], _count: { _all: true } })` to fetch all statuses at once and reduce database roundtrips.
   - For `getDepartmentAnalytics`, remove the redundant `_count: { _all: true }` inside `aggregate` and derive `resolvedIssues` from `resolvedDates.length` since `resolvedDates` array contains the exact same filtered rows.

2. **Fix UX/a11y in IssueCard (UI/UX / Accessibility)**:
   - Edit `src/features/issues/components/issue-card.tsx`.
   - Change the `<article>` wrapper which acts as a clickable card to use a semantic `<button type="button">` or `<Link>` element, or if `onClick` is provided, wrap the inner content appropriately to comply with the "UX/a11y Convention" from memory.
   - Wait, `IssueCard` receives an `onClick`. I will change `<article>` to `<div role="article">` (or `<article>`) if there is no `onClick`, but if there is an `onClick`, I will render a `<button type="button">` instead of just adding `onClick`, `onKeyDown`, `tabIndex`, and `role="button"` to `<article>`.

3. **Verify Changes**:
   - Run `pnpm run build` and `pnpm run test` to make sure changes pass all checks.

4. **Complete Pre-Commit Steps**:
   - Complete pre-commit steps to ensure proper testing, verification, review, and reflection are done.
