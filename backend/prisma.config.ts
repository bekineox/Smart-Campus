import { existsSync } from 'node:fs';
import { defineConfig } from '@prisma/config';

// Prisma skips automatic .env loading whenever prisma.config.ts exists.
if (existsSync('.env') && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile('.env');
}

export default defineConfig({});
