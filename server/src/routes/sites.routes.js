const express = require('express');
const crypto = require('crypto');
const { z } = require('zod');
const { Site, Ping } = require('../models');
const { authMiddleware } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { validateUrlForSSRF } = require('../services/ssrf.service');
const { fetchSafe } = require('../services/fetchSafe');
const { pingSite } = require('../services/ping.service');

const router = express.Router();

// Apply auth middleware to all sites routes
router.use(authMiddleware);

// Time validation format: "HH:MM" in 24h format, or null/empty
const timeFormatRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const createSiteSchema = z.object({
  name: z.string().trim().min(1, 'Site name is required').max(100),
  url: z.string().trim().url('Must be a valid URL starting with http:// or https://').max(500),
  interval_min: z.number().int().refine(val => [5, 10, 14].includes(val), {
    message: 'Interval must be 5, 10, or 14 minutes',
  }).default(10),
  active_from: z.string().nullable().optional().refine(val => !val || timeFormatRegex.test(val), {
    message: 'Active from must be in HH:MM (24-hour) format',
  }),
  active_to: z.string().nullable().optional().refine(val => !val || timeFormatRegex.test(val), {
    message: 'Active to must be in HH:MM (24-hour) format',
  }),
});

const updateSiteSchema = z.object({
  name: z.string().trim().min(1, 'Site name is required').max(100).optional(),
  url: z.string().trim().url('Must be a valid URL starting with http:// or https://').max(500).optional(),
  interval_min: z.number().int().refine(val => [5, 10, 14].includes(val), {
    message: 'Interval must be 5, 10, or 14 minutes',
  }).optional(),
  active_from: z.string().nullable().optional().refine(val => !val || timeFormatRegex.test(val), {
    message: 'Active from must be in HH:MM (24-hour) format',
  }),
  active_to: z.string().nullable().optional().refine(val => !val || timeFormatRegex.test(val), {
    message: 'Active to must be in HH:MM (24-hour) format',
  }),
});

// Helper to format site document for frontend compatibility
function formatSiteJson(siteDoc, uptime24h = 100.0, recentPings = []) {
  return {
    id: siteDoc._id ? siteDoc._id.toString() : siteDoc.id,
    user_id: siteDoc.userId ? siteDoc.userId.toString() : siteDoc.user_id,
    name: siteDoc.name,
    url: siteDoc.url,
    interval_min: siteDoc.intervalMin !== undefined ? siteDoc.intervalMin : siteDoc.interval_min,
    active: siteDoc.active ? 1 : 0,
    verified: siteDoc.verified ? 1 : 0,
    verify_token: siteDoc.verifyToken || siteDoc.verify_token,
    active_from: siteDoc.activeFrom !== undefined ? siteDoc.activeFrom : siteDoc.active_from,
    active_to: siteDoc.activeTo !== undefined ? siteDoc.activeTo : siteDoc.active_to,
    last_ping_at: siteDoc.lastPingAt ? (siteDoc.lastPingAt.toISOString ? siteDoc.lastPingAt.toISOString() : siteDoc.lastPingAt) : (siteDoc.last_ping_at || null),
    last_status: siteDoc.lastStatus !== undefined ? siteDoc.lastStatus : siteDoc.last_status,
    consecutive_fails: siteDoc.consecutiveFails !== undefined ? siteDoc.consecutiveFails : (siteDoc.consecutive_fails || 0),
    alert_sent: siteDoc.alertSent ? 1 : 0,
    created_at: siteDoc.createdAt ? (siteDoc.createdAt.toISOString ? siteDoc.createdAt.toISOString() : siteDoc.createdAt) : (siteDoc.created_at || null),
    uptime_24h: uptime24h,
    recent_pings: recentPings,
  };
}

// Helper to compute 24h uptime percentage
async function calculateUptime24h(siteId) {
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const total = await Ping.countDocuments({ siteId, createdAt: { $gte: twentyFourHoursAgo } });
  if (total === 0) return 100.0;
  const successful = await Ping.countDocuments({ siteId, ok: 1, createdAt: { $gte: twentyFourHoursAgo } });
  return Number(((successful / total) * 100).toFixed(1));
}

// GET /api/sites - List all user sites
router.get('/', async (req, res, next) => {
  try {
    const sites = await Site.find({ userId: req.user.id }).sort({ createdAt: -1 });

    const enrichedSites = await Promise.all(
      sites.map(async (site) => {
        const uptime24h = await calculateUptime24h(site._id);
        const pings = await Ping.find({ siteId: site._id })
          .sort({ createdAt: -1 })
          .limit(10)
          .lean();

        const formattedPings = pings.reverse().map((p) => ({
          id: p._id.toString(),
          site_id: p.siteId.toString(),
          status_code: p.statusCode,
          response_ms: p.responseMs,
          ok: p.ok,
          created_at: p.createdAt ? p.createdAt.toISOString() : null,
        }));

        return formatSiteJson(site, uptime24h, formattedPings);
      })
    );

    res.json({ sites: enrichedSites });
  } catch (err) {
    next(err);
  }
});

// GET /api/sites/:id - Get single site with last 50 pings
router.get('/:id', async (req, res, next) => {
  try {
    const site = await Site.findOne({ _id: req.params.id, userId: req.user.id });
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    const uptime24h = await calculateUptime24h(site._id);
    const pings = await Ping.find({ siteId: site._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const formattedPings = pings.reverse().map((p) => ({
      id: p._id.toString(),
      site_id: p.siteId.toString(),
      status_code: p.statusCode,
      response_ms: p.responseMs,
      ok: p.ok,
      created_at: p.createdAt ? p.createdAt.toISOString() : null,
    }));

    res.json({
      site: {
        ...formatSiteJson(site, uptime24h, formattedPings),
        pings: formattedPings,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/sites - Create new site
router.post('/', validateBody(createSiteSchema), async (req, res, next) => {
  try {
    const { name, url, interval_min = 10, active_from = null, active_to = null } = req.body;

    // Check 5 sites limit
    const count = await Site.countDocuments({ userId: req.user.id });
    if (count >= 5) {
      return res.status(400).json({
        error: 'Site limit reached. You can monitor a maximum of 5 sites on your account.',
      });
    }

    // SSRF Validation
    try {
      await validateUrlForSSRF(url);
    } catch (ssrfErr) {
      return res.status(400).json({
        error: `SSRF check failed: ${ssrfErr.message}`,
      });
    }

    // Generate unique verification token
    const verifyToken = `sleepnot_${crypto.randomBytes(16).toString('hex')}`;

    const newSite = await Site.create({
      userId: req.user.id,
      name,
      url,
      intervalMin: interval_min,
      active: true,
      verified: false,
      verifyToken,
      activeFrom: active_from || null,
      activeTo: active_to || null,
      consecutiveFails: 0,
      alertSent: false,
    });

    res.status(201).json({
      message: 'Site added successfully. Please verify ownership to begin monitoring.',
      site: formatSiteJson(newSite, 100.0, []),
      verification_instructions: {
        url_to_create: `${url.replace(/\/+$/, '')}/sleepnot-verify`,
        expected_response: verifyToken,
        method: 'GET',
        note: 'Make this URL return the plain text token or JSON with this token.',
      },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/sites/:id - Update site
router.put('/:id', validateBody(updateSiteSchema), async (req, res, next) => {
  try {
    const site = await Site.findOne({ _id: req.params.id, userId: req.user.id });
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    const { name, url, interval_min, active_from, active_to } = req.body;

    // If URL changed, validate SSRF and require re-verification
    if (url && url !== site.url) {
      try {
        await validateUrlForSSRF(url);
      } catch (ssrfErr) {
        return res.status(400).json({ error: `SSRF check failed: ${ssrfErr.message}` });
      }
      site.verified = false;
      site.verifyToken = `sleepnot_${crypto.randomBytes(16).toString('hex')}`;
      site.url = url;
    }

    if (name !== undefined) site.name = name;
    if (interval_min !== undefined) site.intervalMin = interval_min;
    if (active_from !== undefined) site.activeFrom = active_from || null;
    if (active_to !== undefined) site.activeTo = active_to || null;

    await site.save();

    res.json({
      message: 'Site updated successfully',
      site: formatSiteJson(site),
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/sites/:id/toggle - Pause / resume site
router.patch('/:id/toggle', async (req, res, next) => {
  try {
    const site = await Site.findOne({ _id: req.params.id, userId: req.user.id });
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    site.active = !site.active;
    await site.save();

    res.json({
      message: site.active ? 'Site monitoring resumed' : 'Site monitoring paused',
      active: site.active ? 1 : 0,
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/sites/:id - Delete site
router.delete('/:id', async (req, res, next) => {
  try {
    const site = await Site.findOne({ _id: req.params.id, userId: req.user.id });
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    await Site.deleteOne({ _id: site._id });
    // Cascade delete pings
    await Ping.deleteMany({ siteId: site._id });

    res.json({ message: 'Site deleted successfully' });
  } catch (err) {
    next(err);
  }
});

// POST /api/sites/:id/verify - Verify ownership
router.post('/:id/verify', async (req, res, next) => {
  try {
    const site = await Site.findOne({ _id: req.params.id, userId: req.user.id });
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    if (site.verified) {
      return res.json({
        verified: true,
        message: 'This site is already verified and actively monitored.',
      });
    }

    // Determine verification target endpoint
    const urlObj = new URL(site.url);
    const checkUrl1 = `${site.url.replace(/\/+$/, '')}/sleepnot-verify`;
    const checkUrl2 = `${urlObj.origin}/sleepnot-verify`;

    const candidates = [checkUrl1];
    if (checkUrl1 !== checkUrl2) {
      candidates.push(checkUrl2);
    }

    let verificationSuccess = false;
    let lastError = null;

    for (const testUrl of candidates) {
      try {
        const response = await fetchSafe(testUrl, { timeoutMs: 15000 });
        if (response.statusCode >= 200 && response.statusCode < 400) {
          if (response.body && response.body.includes(site.verifyToken)) {
            verificationSuccess = true;
            break;
          } else {
            lastError = `Target returned status ${response.statusCode}, but the response body did not contain token "${site.verifyToken}". Received: "${response.body.slice(0, 100)}..."`;
          }
        } else {
          lastError = `Target returned HTTP status ${response.statusCode} at ${testUrl}`;
        }
      } catch (fetchErr) {
        lastError = `Failed to connect to ${testUrl}: ${fetchErr.message}`;
      }
    }

    if (!verificationSuccess) {
      return res.status(400).json({
        error: `Verification failed: ${lastError}`,
        instructions: {
          verify_url: checkUrl1,
          expected_token: site.verifyToken,
        },
      });
    }

    // Verification succeeded
    site.verified = true;
    site.consecutiveFails = 0;
    await site.save();

    res.json({
      verified: true,
      message: 'Site verified successfully! Keep-alive pings will now run automatically.',
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/sites/:id/ping-now - Manually trigger an immediate ping
router.post('/:id/ping-now', async (req, res, next) => {
  try {
    const site = await Site.findOne({ _id: req.params.id, userId: req.user.id }).populate('userId', 'email');
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    const pingResult = await pingSite({
      ...site.toObject(),
      _id: site._id,
      id: site._id.toString(),
      user_email: site.userId ? site.userId.email : null,
    });

    const updatedSite = await Site.findById(site._id);
    const uptime24h = await calculateUptime24h(site._id);
    const pings = await Ping.find({ siteId: site._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    const formattedPings = pings.reverse().map((p) => ({
      id: p._id.toString(),
      site_id: p.siteId.toString(),
      status_code: p.statusCode,
      response_ms: p.responseMs,
      ok: p.ok,
      created_at: p.createdAt ? p.createdAt.toISOString() : null,
    }));

    res.json({
      message: 'Ping executed',
      result: pingResult,
      site: formatSiteJson(updatedSite, uptime24h, formattedPings),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
