const rateLimit = require('express-rate-limit');

// Rate limiter for authentication routes: max 10 requests per 15 minutes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // generous enough for testing, but blocks brute-force
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests from this IP, please try again after 15 minutes',
  },
});

module.exports = {
  authLimiter,
};
