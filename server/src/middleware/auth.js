const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { User } = require('../models');

async function authMiddleware(req, res, next) {
  try {
    // Check httpOnly cookie first, then fallback to Authorization header
    let token = req.cookies && req.cookies.token;
    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ error: 'Authentication required. No token provided.' });
    }

    const decoded = jwt.verify(token, config.JWT_SECRET);
    if (!decoded || !decoded.userId) {
      return res.status(401).json({ error: 'Invalid or expired authentication token.' });
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({ error: 'User no longer exists.' });
    }

    // Invalidate sessions issued before password was reset (tokenVersion check)
    if (user.tokenVersion && (decoded.tokenVersion === undefined || decoded.tokenVersion < user.tokenVersion)) {
      return res.status(401).json({ error: 'Session invalidated due to password reset. Please log in again.' });
    }

    req.user = {
      id: user._id.toString(),
      _id: user._id,
      email: user.email,
      alert_preferences: user.alertPreferences || { downRecoveryEmails: true },
      created_at: user.createdAt ? user.createdAt.toISOString() : new Date().toISOString(),
    };
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Invalid or expired authentication token.' });
    }
    next(err);
  }
}

module.exports = { authMiddleware };
