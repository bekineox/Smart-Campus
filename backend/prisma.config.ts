import { existsSync } from 'node:fs';
import { defineConfig } from '@prisma/config';

// Prisma skips automatic .env loading whenever prisma.config.ts exists.
if (existsSync('.env') && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile('.env');
}

function deriveDirectUrl(databaseUrl: string): string {
  try {
    const parsed = new URL(databaseUrl);
    let changed = false;

    // Supabase pooled connections use `-pooler.<region>` (PgBouncer transaction mode),
    // which breaks Prisma Migrate's session-level pg_advisory_lock.
    if (parsed.hostname.includes('-pooler.')) {
      parsed.hostname = parsed.hostname.replace('-pooler.', '.');
      changed = true;
    }

    if (parsed.searchParams.has('pgbouncer')) {
      parsed.searchParams.delete('pgbouncer');
      changed = true;
    }

    if (parsed.searchParams.has('connection_limit')) {
      parsed.searchParams.delete('connection_limit');
      changed = true;
    }

    return changed ? parsed.toString() : databaseUrl;
  } catch {
    return databaseUrl;
  }
}

const databaseUrl = process.env.DATABASE_URL?.trim();
if (databaseUrl && !process.env.DIRECT_URL?.trim()) {
  process.env.DIRECT_URL = deriveDirectUrl(databaseUrl);
}

const effectiveMigrationUrl = process.env.DIRECT_URL?.trim() || databaseUrl || '';
if (
  effectiveMigrationUrl &&
  process.env.PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK === undefined &&
  (effectiveMigrationUrl.includes('-pooler.') ||
    effectiveMigrationUrl.includes('pgbouncer=true'))
) {
  process.env.PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK = '1';
}

export default defineConfig({});
