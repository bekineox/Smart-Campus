"use strict";

// benchmark.ts
var import_perf_hooks = require("perf_hooks");
var NUM_ISSUES = 1e5;
var statuses = ["OPEN", "IN_PROGRESS", "RESOLVED", "REJECTED", "PENDING"];
var issues = Array.from({ length: NUM_ISSUES }, () => ({
  status: statuses[Math.floor(Math.random() * statuses.length)]
}));
var start1 = import_perf_hooks.performance.now();
var baselineResult = 0;
for (let i = 0; i < 100; i++) {
  baselineResult = issues.filter((issue) => !["RESOLVED", "REJECTED"].includes(issue.status)).length;
}
var end1 = import_perf_hooks.performance.now();
var baselineTime = end1 - start1;
var start2 = import_perf_hooks.performance.now();
var optimizedResult = 0;
var closedStatuses = /* @__PURE__ */ new Set(["RESOLVED", "REJECTED"]);
for (let i = 0; i < 100; i++) {
  optimizedResult = issues.filter((issue) => !closedStatuses.has(issue.status)).length;
}
var end2 = import_perf_hooks.performance.now();
var optimizedTime = end2 - start2;
var start3 = import_perf_hooks.performance.now();
var optimizedResult2 = 0;
for (let i = 0; i < 100; i++) {
  optimizedResult2 = issues.filter((issue) => issue.status !== "RESOLVED" && issue.status !== "REJECTED").length;
}
var end3 = import_perf_hooks.performance.now();
var optimizedTime2 = end3 - start3;
console.log(`Baseline time: ${baselineTime.toFixed(2)} ms`);
console.log(`Optimized (Set) time: ${optimizedTime.toFixed(2)} ms`);
console.log(`Optimized (Logical) time: ${optimizedTime2.toFixed(2)} ms`);
console.log(`Baseline result: ${baselineResult}, Optimized result: ${optimizedResult}, Optimized2 result: ${optimizedResult2}`);
