/**
 * Minimal in-memory sliding-window rate limiter. Keyed by an arbitrary string
 * (typically the authenticated userId). This guards a paid OpenAI key behind a
 * public endpoint from being drained.
 *
 * NOTE: state lives in the process, so on a multi-instance deploy each instance
 * has its own counters. For strict global limits on Vercel, swap this for
 * Upstash/Redis — the call site (rateLimit) stays the same.
 */
const buckets = new Map()

export function rateLimit(key, { limit = 20, windowMs = 60_000 } = {}) {
  const now = Date.now()
  const windowStart = now - windowMs

  const timestamps = (buckets.get(key) || []).filter((t) => t > windowStart)

  if (timestamps.length >= limit) {
    const retryAfterMs = timestamps[0] + windowMs - now
    return { allowed: false, retryAfterSeconds: Math.ceil(retryAfterMs / 1000) }
  }

  timestamps.push(now)
  buckets.set(key, timestamps)
  return { allowed: true, remaining: limit - timestamps.length }
}
