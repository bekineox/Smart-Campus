const { performance } = require('perf_hooks');

const numbers = Array.from({ length: 10000 }, () => Math.floor(Math.random() * 1000000));

performance.mark('start-toLocaleString');
for (const num of numbers) {
  num.toLocaleString();
}
performance.mark('end-toLocaleString');

const formatter = new Intl.NumberFormat(undefined);

performance.mark('start-intl');
for (const num of numbers) {
  formatter.format(num);
}
performance.mark('end-intl');

const measure1 = performance.measure('toLocaleString', 'start-toLocaleString', 'end-toLocaleString');
const measure2 = performance.measure('Intl.NumberFormat', 'start-intl', 'end-intl');

console.log(`toLocaleString: ${measure1.duration.toFixed(2)}ms`);
console.log(`Intl.NumberFormat: ${measure2.duration.toFixed(2)}ms`);
