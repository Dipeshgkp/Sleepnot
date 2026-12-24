const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { z } = require('zod');
const { User, Site, Ping } = require('../models');
const config = require('../config/env');
const { authMiddleware } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const {
  authLimiter,
  forgotPasswordIpLimiter,
  forgotPasswordEmailLimiter,
} = require('../middleware/rateLimiters');
const { sendPasswordResetEmail } = require('../services/email.service');

const router = express.Router();

const signupSchema = z.object({
  email: z.string().trim().email('Invalid email address').max(255),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  terms_accepted: z
    .boolean()
    .optional()
    .refine(val => val === undefined || val === true, {
      message: 'You must agree to the Terms of Service and Privacy Policy',
    }),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(100),
});

const alertPreferencesSchema = z.object({
  downRecoveryEmails: z.boolean(),
});

const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Password is required to confirm account deletion'),
  confirmText: z.string().refine(val => val === 'DELETE', {
    message: 'Please type DELETE to confirm',
  }),
});

const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

const isCrossOriginFrontend = Boolean(
  (process.env.CLIENT_URL || process.env.FRONTEND_URL) &&
  (process.env.CLIENT_URL || process.env.FRONTEND_URL) !== config.APP_URL
);

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: config.NODE_ENV === 'production',
  sameSite: config.NODE_ENV === 'production' ? (isCrossOriginFrontend ? 'none' : 'lax') : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/',
};

function generateToken(user) {
  return jwt.sign(
    {
      userId: user.id || user._id.toString(),
      email: user.email,
      tokenVersion: user.tokenVersion !== undefined ? user.tokenVersion : 0,
    },
    config.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// POST /api/auth/signup & /api/auth/register
const handleSignup = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    // Check if user already exists
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      email: normalizedEmail,
      passwordHash,
      termsAcceptedAt: new Date(),
    });

    const safeUser = {
      id: newUser._id.toString(),
      email: newUser.email,
      created_at: newUser.createdAt ? newUser.createdAt.toISOString() : new Date().toISOString(),
      terms_accepted_at: newUser.termsAcceptedAt ? newUser.termsAcceptedAt.toISOString() : new Date().toISOString(),
      alert_preferences: newUser.alertPreferences || { downRecoveryEmails: true },
    };

    const token = generateToken(safeUser);
    res.cookie('token', token, COOKIE_OPTIONS);

    res.status(201).json({
      message: 'Account created successfully',
      user: safeUser,
      token,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    next(err);
  }
};

router.post('/signup', authLimiter, validateBody(signupSchema), handleSignup);
router.post('/register', authLimiter, validateBody(signupSchema), handleSignup);

// POST /api/auth/login
router.post('/login', authLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const safeUser = {
      id: user._id.toString(),
      email: user.email,
      alert_preferences: user.alertPreferences || { downRecoveryEmails: true },
      created_at: user.createdAt ? user.createdAt.toISOString() : new Date().toISOString(),
    };

    const token = generateToken(safeUser);
    res.cookie('token', token, COOKIE_OPTIONS);

    res.json({
      message: 'Logged in successfully',
      user: safeUser,
      token,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie('token', COOKIE_OPTIONS);
  res.json({ message: 'Logged out successfully' });
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req, res) => {
  res.json({
    user: req.user,
  });
});

// POST /api/auth/forgot-password
// Always returns the same generic message to prevent account/email enumeration
// Rate limited to 5 requests per hour per IP and per email
router.post(
  '/forgot-password',
  forgotPasswordIpLimiter,
  validateBody(forgotPasswordSchema),
  forgotPasswordEmailLimiter,
  async (req, res, next) => {
    try {
      const { email } = req.body;
      const normalizedEmail = email.toLowerCase().trim();

      const user = await User.findOne({ email: normalizedEmail });
      if (user) {
        // Generate cryptographic 32-byte hex token
        const rawToken = crypto.randomBytes(32).toString('hex');
        // Store hashed token in database
        const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

        user.passwordResetToken = hashedToken;
        user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry
        await user.save();

        const originUrl = req.headers.origin || req.headers.referer || config.APP_URL;
        await sendPasswordResetEmail(user.email, rawToken, originUrl);
      }

      // Enumeration-safe generic response
      res.json({
        ok: true,
        message: 'If an account with that email exists, a password reset link has been sent.',
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/auth/reset-password
// Single-use token, 1-hour expiry, invalidates all existing sessions
router.post('/reset-password', authLimiter, validateBody(resetPasswordSchema), async (req, res, next) => {
  try {
    const { token, password } = req.body;

    // Hash incoming token to match stored hash
    const hashedToken = crypto.createHash('sha256').update(token.trim()).digest('hex');

    // Find user with matching unexpired token
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetToken +passwordResetExpires');

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired password reset link' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(password, salt);

    // Invalidate reset token (single-use)
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    // Invalidate all previously issued sessions across all devices
    user.passwordChangedAt = new Date();
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    // Clear any active session cookie on reset
    res.clearCookie('token', COOKIE_OPTIONS);

    res.json({
      ok: true,
      message: 'Password has been reset successfully. Please log in with your new password.',
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/change-password
router.put('/change-password', authMiddleware, validateBody(changePasswordSchema), async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    user.passwordChangedAt = new Date();
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    const safeUser = {
      id: user._id.toString(),
      email: user.email,
      tokenVersion: user.tokenVersion,
    };
    const newToken = generateToken(safeUser);
    res.cookie('token', newToken, COOKIE_OPTIONS);

    res.json({
      ok: true,
      message: 'Password changed successfully',
      token: newToken,
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/alert-preferences
router.put('/alert-preferences', authMiddleware, validateBody(alertPreferencesSchema), async (req, res, next) => {
  try {
    const { downRecoveryEmails } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.alertPreferences) {
      user.alertPreferences = {};
    }
    user.alertPreferences.downRecoveryEmails = Boolean(downRecoveryEmails);
    await user.save();

    res.json({
      ok: true,
      message: 'Alert preferences updated',
      alert_preferences: user.alertPreferences,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/export-data
router.get('/export-data', authMiddleware, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const sites = await Site.find({ userId: req.user.id }).lean();
    const siteIds = sites.map(s => s._id);
    const pings = await Ping.find({ siteId: { $in: siteIds } })
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    const exportPayload = {
      service: 'Sleepnot (Keep-Alive Monitoring)',
      exported_at: new Date().toISOString(),
      user: {
        id: user._id.toString(),
        email: user.email,
        created_at: user.createdAt,
        terms_accepted_at: user.termsAcceptedAt,
        alert_preferences: user.alertPreferences || { downRecoveryEmails: true },
      },
      sites: sites.map(s => ({
        id: s._id.toString(),
        name: s.name,
        url: s.url,
        interval_min: s.intervalMin,
        active: s.active,
        verified: s.verified,
        active_from: s.activeFrom,
        active_to: s.activeTo,
        last_ping_at: s.lastPingAt,
        last_status: s.lastStatus,
        created_at: s.createdAt,
      })),
      pings: pings.map(p => ({
        id: p._id.toString(),
        site_id: p.siteId.toString(),
        status_code: p.statusCode,
        response_ms: p.responseMs,
        ok: p.ok,
        created_at: p.createdAt,
      })),
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="sleepnot-data-${req.user.id}.json"`);
    res.json(exportPayload);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/auth/account
router.delete('/account', authMiddleware, validateBody(deleteAccountSchema), async (req, res, next) => {
  try {
    const { password } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid password. Account deletion aborted.' });
    }

    // Cascade delete sites and all pings
    const sites = await Site.find({ userId: user._id });
    const siteIds = sites.map(s => s._id);

    if (siteIds.length > 0) {
      await Ping.deleteMany({ siteId: { $in: siteIds } });
      await Site.deleteMany({ userId: user._id });
    }

    await User.deleteOne({ _id: user._id });

    res.clearCookie('token', COOKIE_OPTIONS);
    res.json({
      ok: true,
      message: 'Your account and all associated sites and telemetry have been permanently deleted.',
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
