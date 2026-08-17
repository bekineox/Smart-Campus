## 2023-10-25 - [Optimize Enum Sorting in Prisma]
**Learning:** In Prisma with PostgreSQL, enum types can be natively sorted using the `orderBy` query parameter. Previously, the `impactLevel` enum was sorted by fetching all entries matching a filter into Node.js application memory and using an in-memory `Array.prototype.sort()` to order the `issues` array. This in-memory sort caused unnecessary memory consumption, N+1 risk (since it bypasses typical pagination and limits), and CPU overhead.
**Action:** When handling sort options via query params, avoid filtering or branching application logic to perform in-memory sorts for enums if Prisma supports sorting them. Prisma handles PostgreSQL enum sorting natively, preserving memory and preventing data serialization bottlenecks. Always check if a sort can be translated to Prisma's `orderBy`.

## 2023-11-20 - [Debounce Input Fields Triggering router.push]
**Learning:** In the Next.js App Router, updating search params via `router.push` can trigger server-side re-renders and transitions. Firing this on every keystroke in a search input creates significant lag and high CPU usage due to the React tree re-rendering frequently.
**Action:** Always debounce input fields that update the URL search parameters to reduce the frequency of router transitions and improve input responsiveness.
