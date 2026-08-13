## 2024-06-25 - [Debounce Search Input Sync Issue]
**Learning:** Syncing local input state with URL state in React is notoriously prone to race conditions (e.g., a user clicks "Clear Filters" which clears the URL, but an in-flight debounce overwrites it a split-second later).
**Action:** Use a `lastSubmittedSearch` ref to break this race condition, ensuring that the component only pushes updates when the debounced value actively differs from what was last submitted.
