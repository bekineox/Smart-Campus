## Area inspected
UI/UX Consistency and Test Environment

## Problems found
1. P3 - UI inconsistency in Dashboard. Used `caption` instead of `subtitle` property in `AdminDashboardPage` causing the subtitle to not render in the `OverviewMetricProgressCard`.
2. P2 - Test suite failing. End-to-end tests failed because playwright dependencies (browsers) were not installed, some test expectations were outdated, and some act warnings were logged.

## Changes made
1. Changed `caption` to `subtitle` in `src/app/admin/dashboard/page.tsx`.
2. Wrapped state-updating clicks in `tests/unit/components/LoginForm.test.tsx` with `act()`.
3. Updated assertions in `tests/e2e/admin/auth.spec.ts` to expect "Welcome back".
4. Updated email input selector and `h1` assertion in `tests/e2e/student/issue-journey.spec.ts` (the breadcrumb navigation has the text "Report Issue").

## Architecture improvements
None.

## UI/UX improvements
Fixed missing subtitle in admin dashboard overview cards.

## Performance improvements
None.

## Tests / verification
build: PASS
tests: PASS
e2e: PASS

## Remaining issues
None.

## Recommended next area
Consider reviewing the remaining dashboard widgets and forms.
