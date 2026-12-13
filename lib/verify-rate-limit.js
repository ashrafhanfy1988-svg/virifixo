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
    // Use the socket peer until the Render ingress and forwarding-header trust
    // chain have been independently verified. This may group clients behind
    // shared ingress; it is not claimed to be verified per-client identity.
    const key = req.socket?.remoteAddress || "unknown";
    let bucket = buckets.get(key);

    if (!bucket || currentTime >= bucket.resetAt) {
      if (bucket) buckets.delete(key);
      if (buckets.size >= maxBuckets) {
        for (const [client, entry] of buckets) {
          if (currentTime >= entry.resetAt) buckets.delete(client);
        }
      }
      if (buckets.size >= maxBuckets) {
        res.setHeader("Retry-After", "60");
        return res.status(503).json({
          ok: false,
          error: "Verification is temporarily busy. Please try again shortly. | خدمة الفحص مشغولة مؤقتاً. يرجى المحاولة بعد قليل."
        });
      }
      bucket = { count: 0, resetAt: currentTime + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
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
