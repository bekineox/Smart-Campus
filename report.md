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
