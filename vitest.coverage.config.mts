import { mergeConfig } from 'vitest/config';
import baseConfig from './vitest.config.mts';

export default mergeConfig(baseConfig, {
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      // Only modules exercised by the unit suite are measured; Next.js
      // route handlers and pages are covered by the e2e suite instead.
      include: [
        'src/lib/prisma.ts',
        'src/lib/upload-validation.ts',
        'src/lib/auth.ts',
        'src/lib/utils.ts',
        'src/lib/permissions.ts',
        'src/lib/sla.ts',
        'src/lib/design-system.ts',
        'src/lib/events.ts',
        'src/lib/audit.ts',
        'src/hooks/use-auth.ts',
        'src/components/auth/login-form.tsx',
        'src/components/issues/report-issue-form.tsx',
        'src/components/issues/student-card.tsx',
        'src/components/issues/issue-card.tsx',
        'src/lib/cloudinary.ts',
      ],
      exclude: ['**/*.d.ts'],
      thresholds: { lines: 55, functions: 55, branches: 45, statements: 55 },
    },
  },
});
