import { existsSync } from "node:fs";
import type { NextConfig } from "next";

// One .env for the monorepo, in the root. Variables that already exist win.
if (existsSync("../../.env")) process.loadEnvFile("../../.env");

/** Basic security headers for every page and endpoint (MON-07). */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
];

const nextConfig: NextConfig = {
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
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
