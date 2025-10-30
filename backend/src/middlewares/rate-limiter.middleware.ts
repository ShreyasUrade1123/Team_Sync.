import { Request, Response, NextFunction } from 'express';

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const store: RateLimitStore = {};

export interface RateLimitOptions {
  windowMs: number; // Time window in milliseconds
  max: number; // Max requests per window
  message?: string; // Custom error message
  statusCode?: number; // HTTP status code for rate limit response
  keyGenerator?: (req: Request) => string; // Function to generate unique key
  skipSuccessfulRequests?: boolean; // Don't count successful requests
  skipFailedRequests?: boolean; // Don't count failed requests
}

/**
 * Rate limiting middleware factory
 * @param options Configuration options for rate limiting
 * @returns Express middleware function
 */
export const rateLimiter = (options: RateLimitOptions) => {
  const {
    windowMs,
    max,
    message = `Too many requests, please try again later.`,
    statusCode = 429,
    keyGenerator = (req: Request) => req.ip || 'unknown',
    skipSuccessfulRequests = false,
    skipFailedRequests = false,
  } = options;

  return (req: Request, res: Response, next: NextFunction) => {
    const key = keyGenerator(req);
    const now = Date.now();

    // Initialize or get existing record
    if (!store[key] || store[key].resetTime < now) {
      store[key] = {
        count: 0,
        resetTime: now + windowMs,
      };
    }

    const record = store[key];

    // Increment request count
    record.count++;

    // Check if limit exceeded
    if (record.count > max) {
      const retryAfter = Math.ceil((record.resetTime - now) / 1000);

      res.setHeader('X-RateLimit-Limit', max.toString());
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('X-RateLimit-Reset', new Date(record.resetTime).toISOString());
      res.setHeader('Retry-After', retryAfter.toString());

      return res.status(statusCode).json({
        message,
        retryAfter: `${retryAfter} seconds`,
      });
    }

    // Set rate limit headers
    res.setHeader('X-RateLimit-Limit', max.toString());
    res.setHeader('X-RateLimit-Remaining', (max - record.count).toString());
    res.setHeader('X-RateLimit-Reset', new Date(record.resetTime).toISOString());

    // Handle skip options
    const originalSend = res.send;
    res.send = function (body: any): Response {
      const statusCode = res.statusCode;

      if (
        (skipSuccessfulRequests && statusCode < 400) ||
        (skipFailedRequests && statusCode >= 400)
      ) {
        record.count--;
      }

      return originalSend.call(this, body);
    };

    next();
  };
};

/**
 * Cleanup old entries from store (call periodically)
 */
export const cleanupRateLimitStore = () => {
  const now = Date.now();
  Object.keys(store).forEach((key) => {
    if (store[key].resetTime < now) {
      delete store[key];
    }
  });
};

// Auto-cleanup every 10 minutes
setInterval(cleanupRateLimitStore, 10 * 60 * 1000);

/**
 * Preset rate limiters for common use cases
 */
export const rateLimitPresets = {
  // General API rate limit: 100 requests per 15 minutes
  general: rateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: 'Too many requests from this IP, please try again later.',
  }),

  // Strict limit for authentication: 5 requests per 15 minutes
  auth: rateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: 'Too many authentication attempts, please try again later.',
    skipSuccessfulRequests: true, // Only count failed login attempts
  }),

  // Registration limit: 3 requests per hour
  registration: rateLimiter({
    windowMs: 60 * 60 * 1000,
    max: 3,
    message: 'Too many registration attempts, please try again later.',
  }),

  // Password reset: 3 requests per hour
  passwordReset: rateLimiter({
    windowMs: 60 * 60 * 1000,
    max: 3,
    message: 'Too many password reset requests, please try again later.',
  }),

  // File upload: 10 requests per hour
  fileUpload: rateLimiter({
    windowMs: 60 * 60 * 1000,
    max: 10,
    message: 'Too many file upload requests, please try again later.',
  }),

  // API endpoints: 50 requests per minute
  api: rateLimiter({
    windowMs: 60 * 1000,
    max: 50,
    message: 'Too many API requests, please slow down.',
  }),
};

/**
 * Rate limiter per user (requires authentication)
 */
export const userRateLimiter = (options: Omit<RateLimitOptions, 'keyGenerator'>) => {
  return rateLimiter({
    ...options,
    keyGenerator: (req: Request) => {
      // Use user ID if authenticated, otherwise fall back to IP
      return req.user?._id?.toString() || req.ip || 'unknown';
    },
  });
};
