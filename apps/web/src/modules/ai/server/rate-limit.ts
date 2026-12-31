const MAX_REQUESTS = 10;
const WINDOW_MS = 60_000;

type Attempts = Map<string, { count: number; resetAt: number }>;

const shared = globalThis as unknown as { publicAiAttempts?: Attempts };
const attempts = (shared.publicAiAttempts ??= new Map());

/** Limits public assistant calls per client IP (10 per minute). */
export function takePublicChatAttempt(ip: string, now = Date.now()): boolean {
  for (const [key, entry] of attempts) {
    if (entry.resetAt <= now) attempts.delete(key);
  }
  const entry = attempts.get(ip) ?? { count: 0, resetAt: now + WINDOW_MS };
  entry.count += 1;
  attempts.set(ip, entry);
  return entry.count <= MAX_REQUESTS;
}

export function resetPublicChatAttempts() {
  attempts.clear();
}
