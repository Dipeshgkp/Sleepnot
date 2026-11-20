const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { z } = require('zod');
const { User } = require('../models');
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

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: config.NODE_ENV === 'production',
  sameSite: config.NODE_ENV === 'production' ? 'none' : 'lax',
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

// POST /api/auth/signup
router.post('/signup', authLimiter, validateBody(signupSchema), async (req, res, next) => {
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
    });

    const safeUser = {
      id: newUser._id.toString(),
      email: newUser.email,
      created_at: newUser.createdAt ? newUser.createdAt.toISOString() : new Date().toISOString(),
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
});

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

module.exports = router;
