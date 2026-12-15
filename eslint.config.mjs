import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "public/bookmarklet-*.js",
    "convex/_generated/**",
    "convex/betterAuth/_generated/**",
    "webpack.scripts.config.cjs",
    "**/webpack.scripts.config.cjs",
    ".agents",
    ".claude",
    ".vscode",
    "node_modules/**",
    "dist/**",
    "coverage/**",
    ".codex",
    ".impeccable",
    ".minimax",
    ".zcode",
    ".github/**",
    ".hermes/**",
    ".next/**",
    ".vercel/**",
    "out/**",
    "build/**",
  ]),
]);

export default eslintConfig;
