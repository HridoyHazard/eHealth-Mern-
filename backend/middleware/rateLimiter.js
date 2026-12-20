/**
 * Lightweight in-memory rate limiter (no external dependency).
 * Suitable for a single-node deployment; use a shared store (e.g. Redis)
 * if the API is scaled horizontally.
 */
const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 100,
  message = "Too many requests, please try again later.",
} = {}) => {
  const hits = new Map();

  // Periodically clear expired entries to keep memory bounded.
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, windowMs);
  if (cleanup.unref) cleanup.unref();

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      res.set("Retry-After", Math.ceil((entry.resetAt - now) / 1000));
      res.status(429);
      return next(new Error(message));
    }
    next();
  };
};

export default createRateLimiter;
