const { performance } = require('perf_hooks');

const dates = Array.from({ length: 1000 }, () => new Date());

performance.mark('start-toLocaleString');
for (const date of dates) {
  date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
performance.mark('end-toLocaleString');

const formatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

performance.mark('start-intl');
for (const date of dates) {
  formatter.format(date);
}
performance.mark('end-intl');

const measure1 = performance.measure('toLocaleString', 'start-toLocaleString', 'end-toLocaleString');
const measure2 = performance.measure('Intl.DateTimeFormat', 'start-intl', 'end-intl');

console.log(`toLocaleString: ${measure1.duration.toFixed(2)}ms`);
console.log(`Intl.DateTimeFormat: ${measure2.duration.toFixed(2)}ms`);
