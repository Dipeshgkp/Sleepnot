const express = require('express');
const { z } = require('zod');
const { contactLimiter } = require('../middleware/rateLimiters');
const { validateBody } = require('../middleware/validate');
const { sendContactNotification } = require('../services/email.service');
const { Blocklist, Site } = require('../models');

const router = express.Router();

const contactSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().email('Valid email address is required').max(255),
  subject: z.enum([
    'Support',
    'Bug',
    'Feature',
    'Abuse',
    'Privacy Request',
    'Other',
  ]),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000),
  hp: z.string().optional(), // Honeypot field - must be empty
});

const abuseOptOutSchema = z.object({
  domain: z.string().trim().min(3, 'Domain is required').max(255),
  reason: z.string().trim().max(500).optional(),
});

// POST /api/contact
// Rate limited to 5 requests per hour per IP
router.post('/contact', contactLimiter, validateBody(contactSchema), async (req, res, next) => {
  try {
    const { name, email, subject, message, hp } = req.body;

    // Honeypot check: Bots filling hidden field get silent success without dispatching email
    if (hp && hp.trim().length > 0) {
      return res.json({
        ok: true,
        message: 'Thank you for your message. We will review your inquiry shortly.',
      });
    }

    // Dispatch email to internal CONTACT_INBOX with Reply-To set to visitor's email
    // Never crashes if email dispatch fails or SMTP is unconfigured
    await sendContactNotification({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject,
      message: message.trim(),
    });

    res.json({
      ok: true,
      message: 'Your message has been received. The Sleepnot team will respond to your email as soon as possible.',
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/abuse/opt-out
// Allows site and domain owners to permanently block their domain from being monitored
router.post('/abuse/opt-out', contactLimiter, validateBody(abuseOptOutSchema), async (req, res, next) => {
  try {
    const { domain, reason } = req.body;
    let cleanDomain = domain.toLowerCase().trim();

    // Strip protocol if user pasted a full URL
    try {
      if (cleanDomain.startsWith('http://') || cleanDomain.startsWith('https://')) {
        cleanDomain = new URL(cleanDomain).hostname.toLowerCase();
      }
    } catch (e) {}

    // Add to Blocklist collection if not already present
    const existing = await Blocklist.findOne({ domain: cleanDomain });
    if (!existing) {
      await Blocklist.create({
        domain: cleanDomain,
        reason: reason ? reason.trim() : 'Domain owner opt-out request',
      });
    }

    // Immediately pause / deactivate any active sites targeting this domain
    const allSites = await Site.find({ active: true });
    for (const site of allSites) {
      try {
        const siteHost = new URL(site.url).hostname.toLowerCase();
        if (siteHost === cleanDomain || siteHost.endsWith('.' + cleanDomain)) {
          site.active = false;
          await site.save();
        }
      } catch (e) {}
    }

    res.json({
      ok: true,
      message: `Domain "${cleanDomain}" has been added to the opt-out blocklist. No further keep-alive pings or verifications will be executed for this domain.`,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/status - Public service status & metrics (no private data)
router.get('/status', (req, res) => {
  res.json({
    status: 'operational',
    service: 'Sleepnot Keep-Alive Engine',
    timestamp: new Date().toISOString(),
    uptime_seconds: Math.floor(process.uptime()),
    engine: 'active',
    scheduler: 'running (cron interval 60s)',
    limits: {
      max_monitored_sites_per_user: 5,
      supported_intervals_minutes: [5, 10, 14],
      telemetry_retention_days: 7,
      max_concurrent_requests: 20,
    },
  });
});

module.exports = router;
