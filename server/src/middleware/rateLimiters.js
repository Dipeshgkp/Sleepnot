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

// Rate limiter for forgot-password: max 5 requests per hour per IP
const forgotPasswordIpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many password reset requests from this IP address. Please try again after an hour.',
  },
});

// Sliding-window email rate limiter: max 5 requests per hour per email
const emailAttemptsMap = new Map();

function forgotPasswordEmailLimiter(req, res, next) {
  const email = req.body && req.body.email ? String(req.body.email).toLowerCase().trim() : null;
  if (!email) {
    return next();
  }

  const now = Date.now();
  const oneHourAgo = now - 60 * 60 * 1000;

  let timestamps = emailAttemptsMap.get(email) || [];
  // Prune entries older than 1 hour
  timestamps = timestamps.filter((t) => t > oneHourAgo);

  if (timestamps.length >= 5) {
    return res.status(429).json({
      error: 'Too many password reset requests for this email account. Please try again after an hour.',
    });
  }

  timestamps.push(now);
  emailAttemptsMap.set(email, timestamps);

  // Periodically clean up map if it grows
  if (emailAttemptsMap.size > 10000) {
    for (const [key, times] of emailAttemptsMap.entries()) {
      const validTimes = times.filter((t) => t > oneHourAgo);
      if (validTimes.length === 0) {
        emailAttemptsMap.delete(key);
      } else {
        emailAttemptsMap.set(key, validTimes);
      }
    }
  }

  next();
}

// Rate limiter for contact submissions: max 5 requests per hour per IP
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many messages sent from this IP address. Please wait an hour before submitting another inquiry.',
  },
});

module.exports = {
  authLimiter,
  pingNowLimiter,
  verifyLimiter,
  forgotPasswordIpLimiter,
  forgotPasswordEmailLimiter,
  contactLimiter,
};
