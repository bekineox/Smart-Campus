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
        'src/lib/design-system.ts',
        'src/lib/events.ts',
        'src/lib/audit.ts',
        'src/lib/cloudinary.ts',
        'src/features/issues/utils/sla.ts',
        'src/features/issues/utils/issue-permissions.ts',
        'src/features/users/hooks/use-auth.ts',
        'src/features/users/components/login-form.tsx',
        'src/features/issues/components/issue-card.tsx',
      ],
      exclude: ['**/*.d.ts'],
      thresholds: { lines: 55, functions: 55, branches: 45, statements: 55 },
    },
  },
});
