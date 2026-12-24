const config = require('../config/env');

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function normalizeOrigin(url) {
  return url ? url.trim().replace(/\/+$/, '') : null;
}

function getAllowedOrigins() {
  return [
    normalizeOrigin(config.APP_URL),
    normalizeOrigin(process.env.CLIENT_URL),
    normalizeOrigin(process.env.FRONTEND_URL),
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5000',
    'http://127.0.0.1:5000',
    'http://localhost:3000',
  ].filter(Boolean);
}

/**
 * Defense-in-depth CSRF protection for cookie-authenticated state-changing requests.
 * Validates Origin (or Referer fallback) against allowed origins whenever a session
 * cookie is present and the caller is not using explicit Bearer token auth.
 */
function csrfOriginProtection(req, res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  const hasCookieToken = Boolean(req.cookies && req.cookies.token);
  const hasBearerAuth = Boolean(req.headers.authorization && req.headers.authorization.startsWith('Bearer '));

  if (!hasCookieToken || hasBearerAuth) {
    return next();
  }

  const originHeader = req.headers.origin;
  let requestOrigin = normalizeOrigin(originHeader);

  if (!requestOrigin && req.headers.referer) {
    try {
      requestOrigin = normalizeOrigin(new URL(req.headers.referer).origin);
    } catch {
      return res.status(403).json({ error: 'CSRF protection: Invalid Referer header.' });
    }
  }

  if (!requestOrigin) {
    // Allow same-host non-browser clients (e.g. curl/Node integration tests) that omit Origin/Referer,
    // unless Sec-Fetch-Site explicitly signals cross-site.
    const secFetchSite = req.headers['sec-fetch-site'];
    if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
      return res.status(403).json({ error: 'CSRF protection: Cross-site request blocked.' });
    }
    return next();
  }

  const allowedOrigins = getAllowedOrigins();
  const isExplicitlyAllowed = allowedOrigins.includes(requestOrigin);
  const isSameHost = req.headers.host && (
    requestOrigin === `http://${req.headers.host}` ||
    requestOrigin === `https://${req.headers.host}`
  );
  const isDevLocalhost =
    config.NODE_ENV === 'development' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(requestOrigin);

  if (isExplicitlyAllowed || isSameHost || isDevLocalhost) {
    return next();
  }

  return res.status(403).json({
    error: `CSRF protection: Origin "${requestOrigin}" is not permitted for state-changing requests.`,
  });
}

module.exports = {
  csrfOriginProtection,
  getAllowedOrigins,
  normalizeOrigin,
};
