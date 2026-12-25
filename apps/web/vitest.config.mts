import { defineConfig } from "vitest/config";

export default defineConfig({
  // Tests can import "@/..." like the app does (paths of tsconfig.json).
  resolve: { tsconfigPaths: true },
  // One copy of the graphql library for our code and for Yoga, like in the Next.js build.
  test: { server: { deps: { inline: [/graphql/] } } },
});
