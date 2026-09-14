## 2025-02-20 - Prioritize Readability Over Loop Micro-optimizations
**Learning:** Replacing `for...of` loops with traditional indexed `for` loops (`for (let i = 0, len = arr.length; i < len; i++)`) is generally rejected as a micro-optimization that sacrifices readability for negligible gains, violating the Bolt persona's explicit instructions.
**Action:** Always maintain modern, readable iteration methods (`for...of`, `.map`, `.forEach`) unless profiling indicates a massive array where the loop overhead is the definitively proven bottleneck. Focus optimizations on reducing garbage collection (e.g., removing redundant allocations like `new Date()` wrappers around native Date objects).
## 2023-10-25 - [Optimize Enum Sorting in Prisma]
**Learning:** In Prisma with PostgreSQL, enum types can be natively sorted using the `orderBy` query parameter. Previously, the `impactLevel` enum was sorted by fetching all entries matching a filter into Node.js application memory and using an in-memory `Array.prototype.sort()` to order the `issues` array. This in-memory sort caused unnecessary memory consumption, N+1 risk (since it bypasses typical pagination and limits), and CPU overhead.
**Action:** When handling sort options via query params, avoid filtering or branching application logic to perform in-memory sorts for enums if Prisma supports sorting them. Prisma handles PostgreSQL enum sorting natively, preserving memory and preventing data serialization bottlenecks. Always check if a sort can be translated to Prisma's `orderBy`.

## 2023-10-25 - [Debounce Input Changes for router.push in Next.js App Router]
**Learning:** In the Next.js App Router, updating search parameters via `router.push` can cause expensive server-side re-renders and excessive CPU usage/UI lag. If an input field updates URL parameters on every keystroke, it creates a performance bottleneck.
**Action:** Always throttle or debounce input changes that trigger `router.push` (e.g., search filters) using a custom hook like `useDebounce` to wait until the user stops typing before committing the route change.
## 2026-08-20 - N+1 Query Fix with createMany
**Learning:** Using Prisma's `createMany` instead of sequential `create` in a loop dramatically reduces DB overhead and transaction time by resolving N+1 query patterns.
**Action:** When inserting multiple rows into the same table inside a transaction, always prefer bulk insertion strategies like `createMany` rather than iterating over an array and inserting sequentially.
## 2024-11-20 - N+1 Query Optimization with Prisma createManyAndReturn
**Learning:** In Prisma v6, `createManyAndReturn` is highly useful for replacing N+1 inserts where we also need the returned records to trigger subsequent side-effects (like emitting events). This eliminates massive database bottlenecks caused by `Promise.all` `.create` loops.
**Action:** When finding `Promise.all` mapping over individual database inserts, immediately look for opportunities to convert it into a `createManyAndReturn` batch operation, ensuring that any business logic side effects are looped over locally after the database responds.
## 2026-08-20 - Parallelize I/O bounds with Promise.allSettled
**Learning:** Sequential await calls in loops for network or external API operations cause high latency due to sequential round-tripping.
**Action:** Always prefer concurrent processing for independent async tasks, for example `Promise.allSettled` over sequential `await` in loops.

## 2026-08-20 - Optimize Database Inserts with createManyAndReturn
**Learning:** In Prisma >= 5.14.0, bulk insert loops executing independent `.create` queries can be refactored with `createManyAndReturn` to solve N+1 query patterns while retaining the ability to process post-insert side effects (like event emissions) using the returned objects.
**Action:** Always check if a loop containing `.create` queries inside `Promise.all` can be optimized with `createManyAndReturn`, especially when subsequent logic requires the generated database records.
## 2024-05-30 - Network Wait Performance Optimization

**Learning:** Converting sequential `for...of` loops performing network operations (like deleting images from Cloudinary) into parallel operations via `Promise.allSettled(items.map(...))` drastically improves runtime efficiency from O(N) wait time to O(1) wait time, heavily minimizing external latency.
**Action:** When performing bulk I/O or network requests (like batch image deletion) that do not explicitly depend on one another, always map array elements into independent promises and await them collectively (e.g., via `Promise.allSettled` or `Promise.all`).
## 2024-05-18 - Single Query Raw Optimization
**Learning:** For Prisma algorithms that require both sorting based on aggregate logic/raw queries and nested relation inclusions, splitting them into `queryRaw` -> `map IDs` -> `findMany` is an N+1 structural pattern that forces two trips and excessive data transport.
**Action:** Use a single, comprehensive `queryRaw` that leverages `LEFT JOIN` and correlated subqueries (e.g. `(SELECT COUNT(*)...)`) to return the exact shape in one pass, mapping it cleanly back into JS objects in memory.
## 2024-09-05 - Optimize SSE Notification Polling
**Learning:** Polling the database inside an SSE connection loop for every single connected client scales at O(N), leading to an N+1 query meltdown (e.g., 1000 users = 1000 queries every 5s). Furthermore, when converting this to a global polling mechanism, a tight row limit (`take: 100`) combined with an overlapping time window can create a critical bug where the cursor gets permanently stuck fetching the same 100 older records during high traffic bursts.
**Action:** When migrating from per-connection to global polling for cross-instance events, track active connections to only poll when necessary. Critically, ensure the database query row limit (`take`) is scaled appropriately to handle expected global bursts (or implement robust offset/cursor pagination) to prevent time-based cursors from getting stuck under load.

## 2024-05-19 - Promise.all Array Destructuring Misalignment
**Learning:** Adding redundant or unused queries in a `Promise.all` call without updating the destructured variable array exactly can lead to a silent mapping mismatch. This causes downstream variables to hold the wrong resolved data (e.g., getting a number instead of an array), leading to silent logical failures or runtime crashes.
**Action:** When adding or removing promises in a `Promise.all` block, always strictly count and align the variables in the destructuring array. Never leave an unused promise in the array.
## 2024-05-31 - Bulk API Batching
**Learning:** When executing multiple identical third-party API calls (e.g., deleting multiple Cloudinary images) that can be batched, mapping them to concurrent individual requests (like ) still generates excessive HTTP connections and risk rate-limiting. Batch APIs like `cloudinary.api.delete_resources` solve this at the network level.
**Action:** Prioritize checking SDK documentation for bulk/batch endpoints before resorting to parallelizing single-item operations with `Promise.allSettled`.
## 2024-05-31 - Bulk API Batching
**Learning:** When executing multiple identical third-party API calls (e.g., deleting multiple Cloudinary images) that can be batched, mapping them to concurrent individual requests (like `Promise.allSettled(items.map(...))`) still generates excessive HTTP connections and risk rate-limiting. Batch APIs like `cloudinary.api.delete_resources` solve this at the network level.
**Action:** Prioritize checking SDK documentation for bulk/batch endpoints before resorting to parallelizing single-item operations with `Promise.allSettled`.

## 2025-02-14 - Redundant Date Initialization overhead with Prisma
**Learning:** Prisma automatically deserializes `DateTime` database fields into native JavaScript `Date` objects. Wrapping these fields redundantly in `new Date(item.createdAt)` inside loops is a common anti-pattern that creates significant unnecessary object allocation and parsing overhead in V8.
**Action:** When iterating over Prisma results containing date fields, directly access the property (e.g., `item.createdAt.getFullYear()`) rather than re-instantiating a new Date object.
## 2025-02-14 - Optimize User-Agent Parsing in Render Loop
**Learning:** Nested inline ternaries inside a React render loop (specifically within a `.map()` callback) are bad for readability and cause function body re-evaluation during rendering. Extracting these sequential string checks (`.includes`) into a standalone helper function outside the component not only cleans up the JSX but yields a slight micro-performance improvement by using early returns.
**Action:** When reviewing React components with lists, check for complex inline logic in the `.map()` block and extract data-parsing responsibilities to pure utility functions defined outside the component.
## 2026-09-14 - Extracted O(N) inline operations to helper function
**Learning:** To optimize code blocks and React components, avoid inline complex ternary or `if/else` chains inside render loops or array iterations (e.g., `.map()`). Extract pure data parsing logic (like sequential string checks with early returns) into utility helper functions defined outside the iteration scope to prevent unnecessary re-evaluations and improve readability.
**Action:** Extract pure helper logic outside of `.map()` and component render bodies when performance optimization is needed.

## 2024-05-24 - Prisma nested include over manual array mapping
**Learning:** Using Prisma's nested `include` with a `where` clause (e.g. `upvotes: { where: { userId } }`) reduces database roundtrips and in-memory set allocations compared to manually querying relations with an `IN` clause (e.g. `userId: user.id, issueId: { in: issues.map(i => i.id) }`) and joining them in JavaScript.
**Action:** When a related entity (like a user's upvote or like status on an array of posts) needs to be appended to a list of records, prefer the nested `include` approach to offload the join to the database layer.
