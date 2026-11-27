import rateLimit from 'express-rate-limit';

// Rate limiter for general authentication endpoints (login, register)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Limit each IP to 30 auth attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many authentication attempts from this IP, please try again in 15 minutes.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
});

// Strict rate limiter for resending verification or password resets
export const resendLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 6, // Limit each IP to 6 resend requests per hour
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many verification or reset requests. Please wait before trying again.',
    code: 'RESEND_LIMIT_EXCEEDED',
  },
});
