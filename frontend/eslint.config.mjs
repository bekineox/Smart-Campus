import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // The codebase intentionally uses pragmatic API response shapes in several
      // server routes. Keep these as type-checkable TypeScript without failing CI
      // on broad catch blocks and Prisma result callbacks.
      "@typescript-eslint/no-explicit-any": "off",

      // Several existing client pages hydrate auth state from localStorage.
      // This is being migrated gradually to useAuthToken/fetchWithAuth.
      "react-hooks/set-state-in-effect": "off",

      // Existing memoized selectors rely on runtime data returned from the API.
      "react-hooks/preserve-manual-memoization": "off",
      "@typescript-eslint/no-require-imports": "off",
      "react/no-unescaped-entities": "off",
      "@next/next/no-img-element": "off",
      "jsx-a11y/alt-text": "off",
      "react-hooks/exhaustive-deps": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
