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
    // Vendored Stockfish builds. sf-engine.js alone is 1.5 MB of minified
    // WASM glue, and parsing it exhausts the heap.
    "public/*.js",
    "**/node_modules/**",
  ]),
]);

export default eslintConfig;
