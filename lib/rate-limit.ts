type Entry = {count: number; resetAt: number};

const store = new Map<string, Entry>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 8;

export function consumeRateLimit(key: string, now = Date.now()): {allowed: boolean; retryAfter: number} {
  const current = store.get(key);

  if (!current || current.resetAt <= now) {
    store.set(key, {count: 1, resetAt: now + WINDOW_MS});
    return {allowed: true, retryAfter: 0};
  }

  if (current.count >= MAX_REQUESTS) {
    return {allowed: false, retryAfter: Math.ceil((current.resetAt - now) / 1000)};
  }

  current.count += 1;
  return {allowed: true, retryAfter: 0};
}
