import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Tes rumus bersama di lib/. Tanpa DOM: rumus nota tidak bergantung pada browser.
// Alias "@" sama dengan paths "@/*" di tsconfig.json (root apps/web).
const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: { "@": root },
  },
  test: {
    environment: "node",
    include: ["lib/**/*.test.ts"],
  },
});
