import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "playwright-report/**", "test-results/**"]),
  // Skille asystentów AI (skrypty .cjs z require()) i logi przeglądarki – to nie jest kod aplikacji.
  // ".*/skills/**" = podkatalog skills w dowolnym katalogu z kropką (.claude, .cursor, .windsurf…).
  // Nie ignorujemy całych .claude ani .github: .claude/commands i .github/workflows (CI) to część projektu.
  globalIgnores([".*/skills/**", ".github/prompts/**", ".kiro/**", ".playwright-mcp/**"]),
]);
