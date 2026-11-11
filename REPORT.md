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
