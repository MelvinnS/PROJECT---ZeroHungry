import "server-only";

/**
 * Pembatasan percobaan masuk (rate limiter) sederhana sisi server berbasis memori
 * per kombinasi `email + IP`.
 *
 * KETERBATASAN PRODUKSI SERVERLESS:
 * Penyimpanan memori proses ini hanya berlaku per-instance Node.js dan akan ter-reset
 * saat cold start / redeploy. Untuk produksi multi-instance / serverless, pindahkan
 * penyimpanan penghitung ke Redis terpusat (mis. Upstash) atau tabel PostgreSQL.
 */

export interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number;
  lockoutMs: number;
}

interface BucketEntry {
  failures: number[];
  lockedUntil: number | null;
}

const DEFAULT_CONFIG: RateLimitConfig = {
  maxAttempts: 5,
  windowMs: 10 * 60 * 1000, // 10 menit
  lockoutMs: 5 * 60 * 1000, // 5 menit
};

const buckets = new Map<string, BucketEntry>();

function buildKey(email: string, ip: string): string {
  return `${email.trim().toLowerCase()}|${ip.trim() || "unknown"}`;
}

function pruneExpired(nowMs: number, windowMs: number) {
  if (buckets.size < 500) return;
  for (const [key, entry] of buckets.entries()) {
    const recent = entry.failures.filter((t) => nowMs - t < windowMs);
    const lockExpired = !entry.lockedUntil || entry.lockedUntil <= nowMs;
    if (recent.length === 0 && lockExpired) {
      buckets.delete(key);
    }
  }
}

export function checkLoginRateLimit(
  email: string,
  ip: string,
  nowMs = Date.now(),
  config: RateLimitConfig = DEFAULT_CONFIG
): { allowed: boolean; retryAfterSeconds: number } {
  const key = buildKey(email, ip);
  const entry = buckets.get(key);
  if (!entry) return { allowed: true, retryAfterSeconds: 0 };

  if (entry.lockedUntil && entry.lockedUntil > nowMs) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.lockedUntil - nowMs) / 1000)),
    };
  }

  const recent = entry.failures.filter((t) => nowMs - t < config.windowMs);
  if (recent.length >= config.maxAttempts) {
    const lockedUntil = nowMs + config.lockoutMs;
    buckets.set(key, { failures: recent, lockedUntil });
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(config.lockoutMs / 1000),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordLoginFailure(
  email: string,
  ip: string,
  nowMs = Date.now(),
  config: RateLimitConfig = DEFAULT_CONFIG
): { locked: boolean; retryAfterSeconds: number } {
  pruneExpired(nowMs, config.windowMs);
  const key = buildKey(email, ip);
  const prev = buckets.get(key);
  const recent = (prev?.failures ?? []).filter((t) => nowMs - t < config.windowMs);
  recent.push(nowMs);

  if (recent.length >= config.maxAttempts) {
    const lockedUntil = nowMs + config.lockoutMs;
    buckets.set(key, { failures: recent, lockedUntil });
    return {
      locked: true,
      retryAfterSeconds: Math.ceil(config.lockoutMs / 1000),
    };
  }

  buckets.set(key, { failures: recent, lockedUntil: null });
  return { locked: false, retryAfterSeconds: 0 };
}

export function clearLoginFailures(email: string, ip: string): void {
  buckets.delete(buildKey(email, ip));
}

export function resetAllRateLimitBucketsForTest(): void {
  buckets.clear();
}
