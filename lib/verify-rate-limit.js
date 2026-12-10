"use strict";

function createVerifyRateLimiter({
  limit = 30,
  windowMs = 5 * 60 * 1000,
  maxBuckets = 5000,
  now = () => Date.now(),
  buckets = new Map()
} = {}) {
  if (!Number.isInteger(limit) || limit < 1) throw new TypeError("limit must be a positive integer");
  if (!Number.isFinite(windowMs) || windowMs < 1) throw new TypeError("windowMs must be positive");
  if (!Number.isInteger(maxBuckets) || maxBuckets < 1) throw new TypeError("maxBuckets must be a positive integer");

  return function verifyRateLimit(req, res, next) {
    const currentTime = now();
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    let bucket = buckets.get(key);

    if (!bucket || currentTime >= bucket.resetAt) {
      bucket = { count: 0, resetAt: currentTime + windowMs };
    }

    bucket.count += 1;
    buckets.set(key, bucket);

    if (buckets.size > maxBuckets) {
      for (const [client, entry] of buckets) {
        if (currentTime >= entry.resetAt) buckets.delete(client);
      }
      while (buckets.size > maxBuckets) {
        const oldestClient = buckets.keys().next().value;
        if (oldestClient === undefined) break;
        buckets.delete(oldestClient);
      }
    }

    const remaining = Math.max(0, limit - bucket.count);
    const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - currentTime) / 1000));
    res.setHeader("RateLimit-Limit", String(limit));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(Math.ceil((bucket.resetAt - currentTime) / 1000)));

    if (bucket.count > limit) {
      res.setHeader("Retry-After", String(retryAfter));
      return res.status(429).json({
        ok: false,
        error: "Too many verification requests. Please wait before trying again. | طلبات الفحص كثيرة. يرجى الانتظار قبل المحاولة مجدداً."
      });
    }

    return next();
  };
}

module.exports = { createVerifyRateLimiter };
