import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { body } from 'express-validator';

const createRateLimit = (windowMs: number, max: number, message: string) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      error: message
    },
    standardHeaders: true,
    legacyHeaders: false
  });
};

export const authRateLimit = createRateLimit(
  15 * 60 * 1000,
  20,
  'Too many authentication attempts, please try again later'
);

export const generalRateLimit = createRateLimit(
  15 * 60 * 1000,
  100,
  'Too many requests, please try again later'
);

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'https:'],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", 'https://api.emailjs.com']
    }
  },
  crossOriginEmbedderPolicy: false
});

export const sanitizeInput = (req: Request, res: Response, next: NextFunction) => {
  const sanitizeString = (str: string): string => {
    if (typeof str !== 'string') return str;

    return str
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;')
      .replace(/\\/g, '&#x5C;')
      .replace(/`/g, '&#96;')
      .trim();
  };

  const sanitizeObject = (obj: any): any => {
    if (typeof obj === 'string') return sanitizeString(obj);
    if (Array.isArray(obj)) return obj.map(sanitizeObject);

    if (obj && typeof obj === 'object') {
      const sanitized: any = {};
      for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
          sanitized[key] = sanitizeObject(obj[key]);
        }
      }
      return sanitized;
    }

    return obj;
  };

  if (req.body) req.body = sanitizeObject(req.body);
  if (req.query) req.query = sanitizeObject(req.query);

  next();
};

const SQL_INJECTION_PATTERNS = [
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/i,
  /(--|\/\*|\*\/|;|'|"|`)/,
  /(\bOR\b|\bAND\b).*?[=<>]/i,
  /\b(WAITFOR|DELAY)\b/i,
  /\b(XP_|SP_)/i
];

export const preventSQLInjection = (req: Request, res: Response, next: NextFunction): void => {
  const checkForSQLInjection = (value: any): boolean => {
    if (typeof value === 'string') {
      return SQL_INJECTION_PATTERNS.some(pattern => pattern.test(value));
    }
    if (Array.isArray(value)) {
      return value.some(checkForSQLInjection);
    }
    if (value && typeof value === 'object') {
      return Object.values(value).some(checkForSQLInjection);
    }
    return false;
  };

  if (req.body && checkForSQLInjection(req.body)) {
    res.status(400).json({ success: false, error: 'Invalid input detected' });
    return;
  }

  if (req.query && checkForSQLInjection(req.query)) {
    res.status(400).json({ success: false, error: 'Invalid query parameters detected' });
    return;
  }

  next();
};

export const validateEmail = body('email')
  .isEmail()
  .normalizeEmail()
  .withMessage('Please provide a valid email address');

export const validatePassword = body('password')
  .isLength({ min: 8 })
  .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
  .withMessage('Password must be at least 8 characters with uppercase, lowercase, and number');

export const validateName = body('name')
  .isLength({ min: 2, max: 100 })
  .matches(/^[a-zA-Z\s'-]+$/)
  .withMessage('Name must be 2-100 characters and contain only letters, spaces, hyphens, and apostrophes');

export const csrfProtection = (req: Request, res: Response, next: NextFunction): void => {
  if (req.method === 'GET' || req.method === 'OPTIONS' || req.path.startsWith('/api/')) {
    next();
    return;
  }

  const token = req.headers['x-csrf-token'] || req.body['csrf-token'];

  if (!token) {
    res.status(403).json({ success: false, error: 'CSRF token missing' });
    return;
  }

  if (typeof token !== 'string' || token.length < 10) {
    res.status(403).json({ success: false, error: 'Invalid CSRF token' });
    return;
  }

  next();
};