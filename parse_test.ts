const statusGroups = [
  { status: 'REPORTED', _count: { _all: 5 } },
  { status: 'RESOLVED', _count: { _all: 2 } }
];

const reduceGroups = (groups, key) => groups.reduce((acc, curr) => {
    acc[curr[key]] = curr._count._all;
    return acc;
}, {});

const byStatusMap = reduceGroups(statusGroups, 'status');

let reported = byStatusMap.REPORTED || 0;
let assigned = byStatusMap.ASSIGNED || 0;

console.log({ reported, assigned });
