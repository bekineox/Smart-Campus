1. **Create custom hook `useIssueDetail`:**
   - Create a new file `src/features/issues/hooks/use-issue-detail.ts`.
   - Extract the data fetching queries (`issue`, `departments`, `workLogs`, `profile`) and mutations (`updateStatusMutation`, `uploadAfterPhotoMutation`, `routeDepartmentMutation`) from `AdminIssueDetailPage` into this new hook.
   - The hook should accept parameters like `issueId` and `token` and return the data, loading states, and mutation functions.
2. **Refactor `AdminIssueDetailPage`:**
   - Modify `src/app/admin/issues/[id]/page.tsx` to use the new `useIssueDetail` hook.
   - Remove the inline queries and mutations.
   - This will significantly reduce the size of the component and separate business logic from the UI.
3. **Complete pre-commit steps to ensure proper testing, verification, review, and reflection are done.**
4. **Submit the changes with a PR.**
