const MAX_PER_IP = 10;
const MAX_TOTAL = 20;
const WINDOW_MS = 60_000;

type Counter = { count: number; resetAt: number };
type State = { byIp: Map<string, Counter>; total: Counter };

// Counters live in each server instance's memory, like login-attempts.ts.
const shared = globalThis as unknown as { publicAiLimits?: State };
const state = (shared.publicAiLimits ??= { byIp: new Map(), total: { count: 0, resetAt: 0 } });

/** Limits public assistant calls to 10/min per IP and 20/min total per instance. */
export function takePublicChatAttempt(ip: string, now = Date.now()): boolean {
  for (const [key, entry] of state.byIp) {
    if (entry.resetAt <= now) state.byIp.delete(key);
  }
  if (state.total.resetAt <= now) {
    state.total = { count: 0, resetAt: now + WINDOW_MS };
  }
  const ipEntry = state.byIp.get(ip) ?? { count: 0, resetAt: now + WINDOW_MS };
  if (ipEntry.count >= MAX_PER_IP) return false;
  if (state.total.count >= MAX_TOTAL) return false;
  ipEntry.count += 1;
  state.byIp.set(ip, ipEntry);
  state.total.count += 1;
  return true;
}

export function resetPublicChatAttempts() {
  state.byIp.clear();
  state.total = { count: 0, resetAt: 0 };
}
