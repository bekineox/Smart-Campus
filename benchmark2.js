const { performance } = require('perf_hooks');

const dates = Array.from({ length: 1000 }, () => new Date());

performance.mark('start-toLocaleDateString');
for (const date of dates) {
  date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}
performance.mark('end-toLocaleDateString');

const formatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
});

performance.mark('start-intl');
for (const date of dates) {
  formatter.format(date);
}
performance.mark('end-intl');

const measure1 = performance.measure('toLocaleDateString', 'start-toLocaleDateString', 'end-toLocaleDateString');
const measure2 = performance.measure('Intl.DateTimeFormat', 'start-intl', 'end-intl');

console.log(`toLocaleDateString: ${measure1.duration.toFixed(2)}ms`);
console.log(`Intl.DateTimeFormat: ${measure2.duration.toFixed(2)}ms`);
