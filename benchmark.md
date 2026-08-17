# Benchmark Results: `Promise.all(prisma.create)` vs `prisma.createMany`

## Test Details
- Inserted 20 `IssueImage` records to a local PostgreSQL instance.

## Results
- **Baseline (Promise.all with individual creates):** 52.64 ms
- **Optimized (createMany):** 3.34 ms
- **Improvement:** 93.65% faster

This baseline successfully validates the hypothesis that using `createMany` is significantly faster than using an N+1 approach with `Promise.all`.
