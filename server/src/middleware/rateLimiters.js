const rateLimit = require('express-rate-limit');

// Rate limiter for authentication routes: max 20 requests per 15 minutes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many authentication attempts, please try again after 15 minutes',
  },
});

// Rate limiter for manual pings: max 10 requests per minute per IP to prevent DoS against targets
const pingNowLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many ping-now requests. Please wait before triggering another manual ping.',
  },
});

// Rate limiter for site verification attempts: max 30 requests per 15 minutes
const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many verification attempts, please try again later.',
  },
});

module.exports = {
  authLimiter,
  pingNowLimiter,
  verifyLimiter,
};
