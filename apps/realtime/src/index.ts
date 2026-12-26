import { existsSync } from "node:fs";
import { createRealtimeServer } from "./server";

// The .env of the monorepo, in the root. Variables that already exist win.
const envFile = new URL("../../../.env", import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing: set it in .env (see .env.example)`);
  return value;
}

const port = Number(process.env.PORT ?? 4001); // Render chooses the port with PORT

const { server } = createRealtimeServer({
  secret: requiredEnv("REALTIME_INTERNAL_SECRET"),
  allowedOrigins: requiredEnv("ALLOWED_ORIGINS")
    .split(",")
    .map((origin) => origin.trim()),
});

server.listen(port, () => {
  console.log(`realtime service listening on http://localhost:${port}`);
});
