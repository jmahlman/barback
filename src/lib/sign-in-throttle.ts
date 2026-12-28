/**
 * A limit on wrong passwords, per account.
 *
 * Better Auth's own rate limit works per IP address and only on requests to
 * /api/auth. The sign-in form goes through a server action, which never
 * passes that check, so without this anyone could guess passwords as fast as
 * the server can hash them.
 *
 * Counted per account rather than per address because an address header can
 * be forged by anyone who reaches Barback directly. The cost is that someone
 * can hold an account at the limit on purpose, so the window is short, and
 * passkeys and existing sessions are not affected by it.
 *
 * Kept in memory: Barback is one process, and a restart clearing the counts
 * gives an attacker nothing they can trigger.
 */

export const MAX_ATTEMPTS = 10;
export const WINDOW_MS = 5 * 60 * 1000;

/** Bounds memory if someone tries endless made-up accounts. */
const MAX_TRACKED = 10_000;

interface Entry {
  count: number;
  expiresAt: number;
}

const attempts = new Map<string, Entry>();

function keyFor(email: string): string {
  return email.trim().toLowerCase();
}

function makeRoom(now: number): void {
  if (attempts.size < MAX_TRACKED) return;
  for (const [key, entry] of attempts) {
    if (entry.expiresAt <= now) attempts.delete(key);
  }
  // Still full: drop the oldest, which is the first inserted.
  for (const key of attempts.keys()) {
    if (attempts.size < MAX_TRACKED) break;
    attempts.delete(key);
  }
}

/**
 * Count an attempt, and say whether it may go ahead.
 *
 * Counted before the password is checked, so a burst of simultaneous
 * requests cannot all slip in ahead of the first failure.
 */
export function takeSignInAttempt(email: string, now = Date.now()): boolean {
  const key = keyFor(email);
  const entry = attempts.get(key);

  if (entry && entry.expiresAt > now) {
    if (entry.count >= MAX_ATTEMPTS) return false;
    entry.count += 1;
    return true;
  }

  attempts.delete(key);
  makeRoom(now);
  attempts.set(key, { count: 1, expiresAt: now + WINDOW_MS });
  return true;
}

/** The password was right, so the earlier misses were just typos. */
export function clearSignInAttempts(email: string): void {
  attempts.delete(keyFor(email));
}
