import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

/**
 * XSS (Cross-Site Scripting) Protection Middleware
 * Sanitizes user input to prevent XSS attacks
 */

/**
 * Sanitize string to prevent XSS attacks
 */
function sanitizeString(value: string): string {
  if (typeof value !== 'string') return value;

  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

/**
 * Recursively sanitize object
 */
function sanitizeObject(obj: any): any {
  if (typeof obj === 'string') {
    return sanitizeString(obj);
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item));
  }

  if (obj !== null && typeof obj === 'object') {
    const sanitized: any = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        sanitized[key] = sanitizeObject(obj[key]);
      }
    }
    return sanitized;
  }

  return obj;
}

/**
 * XSS protection middleware
 * Sanitizes request body, query, and params
 */
export const xssProtection = (req: Request, res: Response, next: NextFunction) => {
  try {
    // Sanitize body
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeObject(req.body);
    }

    // Sanitize query parameters
    if (req.query && typeof req.query === 'object') {
      req.query = sanitizeObject(req.query);
    }

    // Sanitize URL parameters
    if (req.params && typeof req.params === 'object') {
      req.params = sanitizeObject(req.params);
    }

    // Set security headers
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * CSRF (Cross-Site Request Forgery) Protection
 */

// Store for CSRF tokens (in production, use Redis or database)
const csrfTokenStore = new Map<string, { token: string; expiresAt: number }>();

/**
 * Generate CSRF token
 */
export const generateCsrfToken = (sessionId: string): string => {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + 60 * 60 * 1000; // 1 hour

  csrfTokenStore.set(sessionId, { token, expiresAt });

  return token;
};

/**
 * Verify CSRF token
 */
export const verifyCsrfToken = (sessionId: string, token: string): boolean => {
  const stored = csrfTokenStore.get(sessionId);

  if (!stored) {
    return false;
  }

  // Check if token expired
  if (stored.expiresAt < Date.now()) {
    csrfTokenStore.delete(sessionId);
    return false;
  }

  return stored.token === token;
};

/**
 * CSRF protection middleware
 * Validates CSRF token for state-changing operations (POST, PUT, DELETE, PATCH)
 */
export const csrfProtection = (req: Request, res: Response, next: NextFunction) => {
  // Skip CSRF check for safe methods
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  // Skip for API token authentication (if using JWT)
  if (req.headers.authorization?.startsWith('Bearer ')) {
    return next();
  }

  // Get session ID (from session or cookies)
  const sessionId = req.session?.id || req.cookies?.sessionId;

  if (!sessionId) {
    return res.status(403).json({
      message: 'CSRF protection: No session ID found',
      code: 'CSRF_NO_SESSION',
    });
  }

  // Get CSRF token from request
  const token =
    req.headers['x-csrf-token'] as string ||
    req.body?._csrf ||
    req.query?._csrf as string;

  if (!token) {
    return res.status(403).json({
      message: 'CSRF protection: No CSRF token provided',
      code: 'CSRF_TOKEN_MISSING',
    });
  }

  // Verify token
  if (!verifyCsrfToken(sessionId, token)) {
    return res.status(403).json({
      message: 'CSRF protection: Invalid or expired CSRF token',
      code: 'CSRF_INVALID_TOKEN',
    });
  }

  next();
};

/**
 * Endpoint to get CSRF token
 * Add this to your routes: GET /api/csrf-token
 */
export const getCsrfTokenController = (req: Request, res: Response) => {
  const sessionId = req.session?.id || req.cookies?.sessionId || crypto.randomBytes(16).toString('hex');

  const token = generateCsrfToken(sessionId);

  // Set session ID cookie if not exists
  if (!req.cookies?.sessionId) {
    res.cookie('sessionId', sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 1000, // 1 hour
    });
  }

  res.status(200).json({ csrfToken: token });
};

/**
 * Cleanup expired tokens (call periodically)
 */
export const cleanupCsrfTokens = () => {
  const now = Date.now();
  for (const [sessionId, data] of csrfTokenStore.entries()) {
    if (data.expiresAt < now) {
      csrfTokenStore.delete(sessionId);
    }
  }
};

// Auto-cleanup every 10 minutes
setInterval(cleanupCsrfTokens, 10 * 60 * 1000);

/**
 * Security headers middleware
 * Sets various security-related HTTP headers
 */
export const securityHeaders = (req: Request, res: Response, next: NextFunction) => {
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');

  // Prevent MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // Enable XSS protection
  res.setHeader('X-XSS-Protection', '1; mode=block');

  // Strict Transport Security (HSTS)
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  // Content Security Policy
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: https:; " +
    "font-src 'self' data:; " +
    "connect-src 'self'"
  );

  // Referrer Policy
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Permissions Policy (formerly Feature Policy)
  res.setHeader(
    'Permissions-Policy',
    'geolocation=(), microphone=(), camera=()'
  );

  next();
};

/**
 * Input validation middleware
 * Prevents common injection attacks
 */
export const inputValidation = (req: Request, res: Response, next: NextFunction) => {
  const dangerousPatterns = [
    /<script[^>]*>.*?<\/script>/gi, // Script tags
    /javascript:/gi, // JavaScript protocol
    /on\w+\s*=/gi, // Event handlers
    /<iframe[^>]*>/gi, // Iframes
    /eval\s*\(/gi, // Eval
    /expression\s*\(/gi, // CSS expressions
  ];

  const checkValue = (value: any): boolean => {
    if (typeof value === 'string') {
      return dangerousPatterns.some((pattern) => pattern.test(value));
    }
    if (Array.isArray(value)) {
      return value.some((item) => checkValue(item));
    }
    if (value !== null && typeof value === 'object') {
      return Object.values(value).some((val) => checkValue(val));
    }
    return false;
  };

  // Check body
  if (req.body && checkValue(req.body)) {
    return res.status(400).json({
      message: 'Invalid input detected',
      code: 'INVALID_INPUT',
    });
  }

  // Check query
  if (req.query && checkValue(req.query)) {
    return res.status(400).json({
      message: 'Invalid query parameters detected',
      code: 'INVALID_QUERY',
    });
  }

  next();
};

/**
 * Combined security middleware
 * Applies all security measures
 */
export const applySecurity = [
  securityHeaders,
  xssProtection,
  inputValidation,
];
