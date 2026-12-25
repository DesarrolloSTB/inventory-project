import { defineConfig } from "vitest/config";

// Tests can import "@/..." like the app does (paths of tsconfig.json).
export default defineConfig({ resolve: { tsconfigPaths: true } });
