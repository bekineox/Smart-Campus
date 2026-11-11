## Area inspected
Dashboard RecentIssues Component

## Problems found
1. P1 - Architecture/UX: `RecentIssues` and its row component `RecentIssueRow` use an `onClick` prop which gets mapped to a `<button>` element that triggers `router.push()`. This forces client-side rendering evaluation, creates unnecessary prop-drilling of `router.push`, and results in poor UX because it does not act as a standard link (cannot right-click to open in new tab).

## Changes made
1. Refactored `RecentIssueRow` to accept an `href` string instead of `onClick`.
2. Changed the underlying interactive element in `RecentIssueRow` from `<button>` to Next.js `<Link>` when a URL is provided.
3. Updated `RecentIssues` component to accept `getRouteUrl: (issueId: string) => string` instead of `onIssueClick`.
4. Refactored `src/app/admin/dashboard/page.tsx`, `src/app/department/dashboard/page.tsx`, and `src/app/student/dashboard/page.tsx` to provide `getRouteUrl` and pass native URLs for navigation instead of using `router.push`.

## Architecture improvements
Removed component prop-drilling of Next.js navigation primitives by switching to standard callback URLs and native `<Link>` components, better separating UI components from route-based behavior.

## UI/UX improvements
Recent issue rows are now native links. Users can hover, see the destination URL, and right-click to open issues in new tabs.

## Performance improvements
Avoids unnecessary programmatic client-side navigation handling inside row components by letting the native link handle prefetching and routing.

## Tests / verification
lint: PASS
typecheck: PASS
tests: PASS
build: PASS

## Remaining issues
Other list components (like `IssueCard`) might still rely on `onClick`/`router.push` instead of Next.js `Link`.

## Recommended next area
Audit `IssueCard` and other list elements that act as navigational rows to replace their `onClick` handlers with semantic `href` attributes and `<Link>` components.
