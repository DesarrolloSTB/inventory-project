import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

// The same .env as the app: the tests sign the webhook with its secret.
if (existsSync("../../.env")) process.loadEnvFile("../../.env");

const port = process.env.PORT ?? "3000";

export default defineConfig({
  testDir: "tests/e2e",
  // All the tests share the seeded database, so they run one by one.
  workers: 1,
  timeout: 60_000, // `next dev` compiles each route the first time
  use: { baseURL: `http://localhost:${port}` },
  webServer: [
    {
      command: "pnpm dev",
      url: `http://localhost:${port}/api/health`,
      reuseExistingServer: true,
    },
    {
      command: "pnpm --filter @inventory/realtime start",
      url: "http://localhost:4001/health",
      env: { PORT: "4001" }, // PORT is for the web app
      reuseExistingServer: true,
    },
  ],
});
