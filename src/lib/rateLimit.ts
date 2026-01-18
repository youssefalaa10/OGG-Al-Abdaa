// In-memory rate limiter for contact form API
// Suitable for single-instance VPS deployment

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

class InMemoryRateLimiter {
  private requests: Map<string, RateLimitEntry> = new Map();
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(maxRequests: number = 5, windowMs: number = 15 * 60 * 1000) {
    // Default: 5 requests per 15 minutes
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    // Cleanup old entries every 5 minutes
    this.startCleanup();
  }

  private startCleanup() {
    this.cleanupInterval = setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of this.requests.entries()) {
        if (entry.resetTime < now) {
          this.requests.delete(key);
        }
      }
    }, 5 * 60 * 1000); // Every 5 minutes
  }

  checkLimit(identifier: string): { allowed: boolean; remaining: number; resetAt: number } {
    const now = Date.now();
    const entry = this.requests.get(identifier);

    if (!entry || entry.resetTime < now) {
      // No entry or window expired, create new entry
      const resetTime = now + this.windowMs;
      this.requests.set(identifier, {
        count: 1,
        resetTime,
      });
      return {
        allowed: true,
        remaining: this.maxRequests - 1,
        resetAt: resetTime,
      };
    }

    // Entry exists and is within window
    if (entry.count >= this.maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: entry.resetTime,
      };
    }

    // Increment count
    entry.count++;
    return {
      allowed: true,
      remaining: this.maxRequests - entry.count,
      resetAt: entry.resetTime,
    };
  }

  clear() {
    this.requests.clear();
  }

  destroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.clear();
  }
}

// Create singleton instance
const contactFormRateLimiter = new InMemoryRateLimiter(5, 15 * 60 * 1000);

export { contactFormRateLimiter };
