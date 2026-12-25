const MAX_ATTEMPTS = 5;
const WINDOW_MS = 60_000;

type Attempts = Map<string, { count: number; resetAt: number }>;

/**
 * Sign-in attempts per email (MON-02). They live in the memory of this server:
 * enough for one instance, but several instances would need a shared store.
 * `globalThis`, because Next.js loads this file once for the login form and
 * again for /api/auth, and both must share the same count.
 */
const shared = globalThis as unknown as { loginAttempts?: Attempts };
const attempts = (shared.loginAttempts ??= new Map());

/** Counts one attempt. Returns false from the 6th one in the same minute. */
export function takeLoginAttempt(email: string, now = Date.now()): boolean {
  for (const [key, entry] of attempts) {
    if (entry.resetAt <= now) attempts.delete(key);
  }
  const entry = attempts.get(email) ?? { count: 0, resetAt: now + WINDOW_MS };
  entry.count += 1;
  attempts.set(email, entry);
  return entry.count <= MAX_ATTEMPTS;
}

/** A correct password starts the count again. */
export function clearLoginAttempts(email: string) {
  attempts.delete(email);
}
