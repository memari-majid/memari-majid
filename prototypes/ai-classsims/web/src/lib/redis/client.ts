import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/**
 * Upstash Redis — rate limiting. Optional until KV_REST_* env vars are set.
 */
function redis() {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

const r = redis();

export const apiLimiter = r
  ? new Ratelimit({
      redis: r,
      limiter: Ratelimit.slidingWindow(30, "5 m"),
      analytics: true,
      prefix: "AI-ClassSims:api",
    })
  : null;

export const authIpLimiter = r
  ? new Ratelimit({
      redis: r,
      limiter: Ratelimit.slidingWindow(10, "1 m"),
      prefix: "AI-ClassSims:auth:ip",
    })
  : null;
