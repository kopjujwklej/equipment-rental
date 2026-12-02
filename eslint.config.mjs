import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "playwright-report/**", "test-results/**"]),
  // Skille i konfiguracja asystentów AI (skrypty .cjs z require()) – to nie jest kod aplikacji,
  // więc nie podlega regułom projektu. .claude/skills zamiast całego .claude, bo komendy
  // projektu (.claude/commands) zostają objęte lintem, gdyby kiedyś zawierały kod.
  globalIgnores([
    ".claude/skills/**",
    ".agents/**",
    ".augment/**",
    ".codebuddy/**",
    ".codewhale/**",
    ".continue/**",
    ".cursor/**",
    ".factory/**",
    ".gemini/**",
    ".github/prompts/**", // tylko prompty – .github/workflows (CI w części 3) zostaje poza tą listą
    ".kilocode/**",
    ".kiro/**",
    ".opencode/**",
    ".playwright-mcp/**",
    ".qoder/**",
    ".roo/**",
    ".trae/**",
    ".warp/**",
    ".windsurf/**",
  ]),
]);
