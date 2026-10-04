## Area inspected

Admin dashboard UI / components (`src/app/admin/dashboard/page.tsx`, `src/features/dashboard/components/OverviewMetricProgressCard.tsx`)

## Problems found

1. Accessibility issue: Multiple `Card` and `div` elements were using `onClick={() => router.push(...)}` to act as clickable navigation links. This is a common accessibility anti-pattern because screen readers and keyboard navigation rely on proper semantic HTML (like `<a href="...">`) to correctly interpret and navigate interactive links.

## Changes made

1. Replaced `onClick` handlers with Next.js `<Link>` elements for semantic wrapping of "Active Queue", "Community Votes", "Verification", and department summary rows in `src/app/admin/dashboard/page.tsx`.
2. Wrapped `Card` rendering inside `OverviewMetricProgressCard` with a conditionally rendered `<Link>` element instead of using a click handler to preserve correct DOM semantics when an `href` prop is supplied.
3. Cleaned up unused `useRouter` import and hook inside `OverviewMetricProgressCard.tsx`.

## Architecture improvements

- Improved UI component reusability and semantic structure. Removed side-effects (`router.push`) from purely presentational cards, allowing them to remain dumb components (relying on wrappers to handle behavior).

## UI/UX improvements

- Drastically improved accessibility and native user experience (e.g., users can now right-click to "Open in new tab" and focus items properly).

## Performance improvements

- Unchanged. Client-side routing is still intact.

## Tests / verification

```text
lint: PASS (verified via build)
typecheck: PASS (verified via build)
tests: PASS
build: PASS
```

## Remaining issues

- Buttons in `page.tsx` for Quick Admin Commands still use `onClick={router.push(...)`. While this is less problematic than `div` (because `<button>` is semantically interactive), replacing these with actual `<Link>` equivalents could be considered for future a11y alignment.

## Recommended next area

- Review remaining instances of `onClick` routing for Quick Actions in `page.tsx` or similar pages in `student/dashboard/page.tsx` and `department/dashboard/page.tsx`.
