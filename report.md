## Area inspected
Student Issue Reporting (src/app/student/report-issue/page.tsx)

## Problems found
1. The `CreateIssuePage` component was an oversized God component (587 lines).
2. UI rendering, API mutation logic, duplicate checking logic, and heavy form state were all mixed in one component.
3. Multiple unrelated steps (details, location, evidence) were contained within conditional rendering blocks in one file.

## Changes made
1. Created `useCreateIssue.ts` hook to encapsulate all form state, duplication checking logic, and mutation logic.
2. Extracted form steps into individual, highly cohesive components:
   - `CreateIssueDetailsStep`
   - `CreateIssueLocationStep`
   - `CreateIssueEvidenceStep`
3. Extracted shared UI parts into smaller components:
   - `CreateIssueStepIndicator`
   - `DuplicateCandidatesList`
4. Rewrote `CreateIssuePage` to act purely as the compositional layout layer.
5. Removed all unused intermediate script artifacts generated during the refactoring process.

## Architecture improvements
- Decoupled business logic (API mutations, file validations, location coordinate manipulation) from view components via the custom hook abstraction.
- Implemented MVC-inspired layered architecture by isolating UI structure from data operations.

## UI/UX improvements
None directly (visuals and behaviour remained identical by design to prevent regression).

## Performance improvements
None directly, though smaller components reduce the re-render boundary slightly.

## Tests / verification
lint: PASS
typecheck: PASS
tests: PASS
build: PASS

## Remaining issues
The `IssueService` backend API still remains somewhat large and could be split in future runs.

## Recommended next area
Backend Services (`src/features/issues/services/issue.service.ts`)
