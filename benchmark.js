const { performance } = require('perf_hooks');

async function benchmark(label, fn, count) {
    const items = Array.from({ length: count }).map((_, i) => ({ publicId: `test_${i}` }));
    const start = performance.now();
    await fn(items);
    const end = performance.now();
    console.log(`[${label}] Deleting ${count} items took: ${(end - start).toFixed(2)}ms`);
}

async function sequentialDelete(items) {
    for (const img of items) {
        try {
            await new Promise(resolve => setTimeout(resolve, 50)); // Mock network delay
        } catch (err) {
            console.error(err);
        }
    }
}

async function concurrentDelete(items) {
    await Promise.allSettled(
        items.map(async (img) => {
            try {
                await new Promise(resolve => setTimeout(resolve, 50)); // Mock network delay
            } catch (err) {
                console.error(err);
            }
        })
    );
}

async function run() {
    console.log("Running benchmarks with 50ms simulated network delay per image deletion...");
    await benchmark("Sequential", sequentialDelete, 5);
    await benchmark("Concurrent", concurrentDelete, 5);
}

run();
