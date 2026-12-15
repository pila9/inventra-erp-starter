import type { Response } from "express";
import { HttpError } from "./httpError.js";

const defaultMaxAttempts = 10;
const windowMs = 15 * 60 * 1000;

// In memory only: each server instance keeps its own counters.
const attempts = new Map<string, { count: number; resetAt: number }>();

/** Seconds to wait before `key` may try again, or 0 if this attempt is allowed. */
function registerAttempt(key: string, maxAttempts: number): number {
  const now = Date.now();
  const attempt = attempts.get(key);
  if (!attempt || attempt.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return 0;
  }
  if (attempt.count >= maxAttempts) return Math.ceil((attempt.resetAt - now) / 1000);
  attempt.count += 1;
  return 0;
}

/** Counts an attempt and answers 429 with `Retry-After` once the limit is reached. */
export function enforceRateLimit(response: Response, key: string, message: string, maxAttempts = defaultMaxAttempts) {
  const retryAfter = registerAttempt(key, maxAttempts);
  if (retryAfter > 0) {
    response.setHeader("Retry-After", String(retryAfter));
    throw new HttpError(429, message);
  }
}

export function resetRateLimit(key: string) {
  attempts.delete(key);
}
