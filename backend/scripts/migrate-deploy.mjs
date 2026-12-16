import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const backendDir = resolve(__dirname, '..');
const prismaBin = resolve(
  backendDir,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'prisma.cmd' : 'prisma',
);

const MAX_COLD_START_RETRIES = 3;
const RETRY_DELAY_MS = 3000;

function sleep(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function runPrismaMigrateDeploy(extraEnv = {}) {
  if (!existsSync(prismaBin)) {
    console.error(`Prisma CLI binary not found at ${prismaBin}`);
    return { status: 1, output: '' };
  }

  const result = spawnSync(prismaBin, ['migrate', 'deploy'], {
    cwd: backendDir,
    env: { ...process.env, ...extraEnv },
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });

  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);

  return {
    status: result.status ?? 1,
    output: `${result.stdout ?? ''}\n${result.stderr ?? ''}`,
  };
}

let attempt = 0;
let disableAdvisoryLock = process.env.PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK === '1';

while (attempt < MAX_COLD_START_RETRIES) {
  attempt += 1;
  const extraEnv = disableAdvisoryLock
    ? { PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK: '1' }
    : {};

  const { status, output } = runPrismaMigrateDeploy(extraEnv);
  if (status === 0) {
    process.exit(0);
  }

  const isAdvisoryLockTimeout =
    output.includes('pg_advisory_lock') || output.includes('P1002');
  const isTransientColdStart =
    output.includes('P1001') || output.includes('P1002');

  if (isAdvisoryLockTimeout && !disableAdvisoryLock) {
    console.warn(
      'Prisma advisory lock timed out; retrying with PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK=1...',
    );
    disableAdvisoryLock = true;
    continue;
  }

  if (isTransientColdStart && attempt < MAX_COLD_START_RETRIES) {
    console.warn(
      `Database not ready yet (attempt ${attempt}/${MAX_COLD_START_RETRIES}); retrying in ${RETRY_DELAY_MS / 1000}s...`,
    );
    sleep(RETRY_DELAY_MS);
    continue;
  }

  process.exit(status);
}
