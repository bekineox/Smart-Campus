import { performance } from 'perf_hooks';

const NUM_ISSUES = 100000;
const statuses = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'REJECTED', 'PENDING'];
const issues = Array.from({ length: NUM_ISSUES }, () => ({
  status: statuses[Math.floor(Math.random() * statuses.length)]
}));

// Baseline
const start1 = performance.now();
let baselineResult = 0;
for (let i = 0; i < 100; i++) {
  baselineResult = issues.filter((issue) => !['RESOLVED', 'REJECTED'].includes(issue.status)).length;
}
const end1 = performance.now();
const baselineTime = end1 - start1;

// Optimized (Set)
const start2 = performance.now();
let optimizedResult = 0;
const closedStatuses = new Set(['RESOLVED', 'REJECTED']);
for (let i = 0; i < 100; i++) {
  optimizedResult = issues.filter((issue) => !closedStatuses.has(issue.status)).length;
}
const end2 = performance.now();
const optimizedTime = end2 - start2;

// Optimized 2 (Logical operators)
const start3 = performance.now();
let optimizedResult2 = 0;
for (let i = 0; i < 100; i++) {
  optimizedResult2 = issues.filter((issue) => issue.status !== 'RESOLVED' && issue.status !== 'REJECTED').length;
}
const end3 = performance.now();
const optimizedTime2 = end3 - start3;

console.log(`Baseline time: ${baselineTime.toFixed(2)} ms`);
console.log(`Optimized (Set) time: ${optimizedTime.toFixed(2)} ms`);
console.log(`Optimized (Logical) time: ${optimizedTime2.toFixed(2)} ms`);
console.log(`Baseline result: ${baselineResult}, Optimized result: ${optimizedResult}, Optimized2 result: ${optimizedResult2}`);
