import { defineConfig } from "vitest/config";

export default defineConfig({
  // Tests can import "@/..." like the app does (paths of tsconfig.json).
  resolve: { tsconfigPaths: true },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"], // tests/e2e/*.spec.ts belong to Playwright
    // One copy of the graphql library for our code and for Yoga, like in the Next.js build.
    server: { deps: { inline: [/graphql/] } },
  },
});
