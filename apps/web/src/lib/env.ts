/** Reads a variable that the server needs. Without it the request answers 500. */
export function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing: set it in .env (see .env.example)`);
  return value;
}
