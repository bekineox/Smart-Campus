1. **Apply Refactoring (MVC & Separation of Concerns):**
   - Use `run_in_bash_session` to execute a script that will replace the inline form logic and states in `src/app/student/report-issue/page.tsx` with the `useCreateIssue` hook from `src/features/issues/hooks/useCreateIssue`.
   - The script will update JSX within `page.tsx` to utilize `CreateIssueDetailsStep`, `CreateIssueLocationStep`, `DuplicateCandidatesList`, and `CreateIssueEvidenceStep`.
   - Update unused imports such as `useState`, `useMutation`, etc. in `page.tsx` to maintain good code health.
2. **Verify Change Application:**
   - Use `run_in_bash_session` with `cat src/app/student/report-issue/page.tsx` to visually verify the refactored code was applied properly.
3. **Verify Functionality:**
   - Use `run_in_bash_session` to run `pnpm run build` to confirm compilation.
   - Use `run_in_bash_session` to run `pnpm run test` to confirm test suite passes.
4. **Complete Pre Commit Steps:**
   - Complete pre commit steps to ensure proper testing, verification, review, and reflection are done.
