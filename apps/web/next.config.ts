import { existsSync } from "node:fs";
import type { NextConfig } from "next";

// One .env for the monorepo, in the root. Variables that already exist win.
if (existsSync("../../.env")) process.loadEnvFile("../../.env");

const nextConfig: NextConfig = {
  /* config options here */
  transpilePackages: ["@inventory/ui", "@inventory/schemas", "@inventory/db"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
