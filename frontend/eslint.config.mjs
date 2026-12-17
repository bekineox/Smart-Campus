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

      // Prevent invalid <a><button> nesting: navigation CTAs must use <ButtonLink>.
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "JSXElement[openingElement.name.name='Link'] > JSXElement[openingElement.name.name='Button']",
          message:
            "Do not nest <Button> inside <Link> (renders invalid <a><button>). Use <ButtonLink href=\"...\"> from '@/components/ui/button' instead.",
        },
        {
          selector:
            "JSXElement[openingElement.name.name='Link'] > JSXElement[openingElement.name.name='ButtonLink']",
          message:
            "<ButtonLink> already renders a <Link>. Do not nest it inside another <Link>.",
        },
      ],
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
