1.  **Refactor A11y & Navigation Elements (UI/UX / Accessibility)**
    - *Problem*: Several pages use non-interactive elements like `Card` or `div` as clickable navigation links with an `onClick={() => router.push(...)}` handler, violating accessibility guidelines (missing semantic tags).
    - *Action*: Refactor these patterns to use Next.js `<Link>` components or proper semantic HTML. [DONE]
    - *Feedback*: Clean up unused `useRouter` imports and hooks in `OverviewMetricProgressCard.tsx` and `page.tsx` since `Link` replaces `router.push`.

2.  **Clean up unused variables**
    - Remove `useRouter` import and hook from `src/features/dashboard/components/OverviewMetricProgressCard.tsx`.
    - Check if `useRouter` is still used in `src/app/admin/dashboard/page.tsx` (it might be used elsewhere). Wait, `router.push` is used for `Quick Admin Commands` buttons! So `useRouter` shouldn't be completely removed from `page.tsx` unless we also refactored those, which we didn't. Let's check `page.tsx`.

3.  **Run tests and build**
    - Verify tests and builds again after cleanup.

4.  **Complete pre-commit steps**
    - Complete pre-commit steps to ensure proper testing, verification, review, and reflection are done.

5.  **Submit Changes**
    - Submit the changes with an appropriate commit message.
