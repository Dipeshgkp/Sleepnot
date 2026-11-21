const express = require('express');
const crypto = require('crypto');
const { z } = require('zod');
const { Site, Ping, Blocklist } = require('../models');
const { authMiddleware } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { validateUrlForSSRF } = require('../services/ssrf.service');
const { fetchSafe } = require('../services/fetchSafe');
const { pingSite } = require('../services/ping.service');
const { pingNowLimiter, verifyLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

// Apply auth middleware to all sites routes
router.use(authMiddleware);

// In-memory mutex lock per user to prevent concurrent race condition bypassing the 5-site quota
const userCreationLocks = new Map();

const getUserId = (user) => (user?._id || user?.id);
const getUserIdString = (user) => (user?.id || user?._id || '').toString();

async function withUserLock(userId, fn) {
  while (userCreationLocks.has(userId)) {
    await userCreationLocks.get(userId);
  }
  let resolveLock;
  const lockPromise = new Promise(resolve => { resolveLock = resolve; });
  userCreationLocks.set(userId, lockPromise);
  try {
    return await fn();
  } finally {
    userCreationLocks.delete(userId);
    resolveLock();
  }
}

// Time validation format: "HH:MM" in 24h format, or null/empty
const timeFormatRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const createSiteSchema = z.object({
  name: z.string().trim().min(1, 'Site name is required').max(100).refine(
    val => !/[<>]/.test(val),
    { message: 'Site name cannot contain HTML tags or angle brackets' }
  ),
  url: z.string().trim().url('Must be a valid URL starting with http:// or https://').max(500),
  interval_min: z.number().int().refine(val => [5, 10, 14].includes(val), {
    message: 'Interval must be 5, 10, or 14 minutes',
  }).default(10),
  auto_verify: z.boolean().optional().default(false),
  active_from: z.string().nullable().optional().refine(val => !val || timeFormatRegex.test(val), {
    message: 'Active from must be in HH:MM (24-hour) format',
  }),
  active_to: z.string().nullable().optional().refine(val => !val || timeFormatRegex.test(val), {
    message: 'Active to must be in HH:MM (24-hour) format',
  }),
});

const updateSiteSchema = z.object({
  name: z.string().trim().min(1, 'Site name is required').max(100).refine(
    val => !/[<>]/.test(val),
    { message: 'Site name cannot contain HTML tags or angle brackets' }
  ).optional(),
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

// Helper to match verification token across plain text, JSON, and HTML meta tags
function checkTokenMatch(body, expectedToken) {
  if (!body) return false;
  const rawBody = String(body).trim();
  const cleanBody = rawBody.replace(/^["']|["']$/g, '').trim();

  // 1. Direct equality (plain text)
  if (rawBody === expectedToken || cleanBody === expectedToken) {
    return true;
  }

  // 2. JSON property match
  try {
    const json = JSON.parse(rawBody);
    if (
      json === expectedToken ||
      (typeof json === 'object' && json !== null && (
        json.token === expectedToken ||
        json.verify_token === expectedToken ||
        json.verification_token === expectedToken ||
        json.sleepnot === expectedToken
      ))
    ) {
      return true;
    }
  } catch (e) {}

  // 3. HTML <meta name="sleepnot-verify" content="TOKEN"> or <meta name="sleepnot" content="TOKEN">
  const metaRegex1 = /<meta\s+[^>]*name=["'](sleepnot-verify|sleepnot)["'][^>]*content=["']([^"']+)["']/i;
  const match1 = rawBody.match(metaRegex1);
  if (match1 && match1[2]?.trim() === expectedToken) {
    return true;
  }

  const metaRegex2 = /<meta\s+[^>]*content=["']([^"']+)["'][^>]*name=["'](sleepnot-verify|sleepnot)["']/i;
  const match2 = rawBody.match(metaRegex2);
  if (match2 && match2[1]?.trim() === expectedToken) {
    return true;
  }

  // 4. Substring containment
  if (rawBody.includes(expectedToken)) {
    return true;
  }

  return false;
}

// Helper to normalize URLs for consistent duplicate detection
function normalizeSiteUrl(inputUrl) {
  if (!inputUrl || typeof inputUrl !== 'string') return '';
  const trimmed = inputUrl.trim();
  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();
    const hostname = parsed.hostname.toLowerCase();
    const port = parsed.port ? `:${parsed.port}` : '';
    let pathname = parsed.pathname || '';
    if (pathname.length > 1 && pathname.endsWith('/')) {
      pathname = pathname.replace(/\/+$/, '');
    } else if (pathname === '/') {
      pathname = '';
    }
    const search = parsed.search || '';
    return `${protocol}//${hostname}${port}${pathname}${search}`;
  } catch (e) {
    return trimmed.toLowerCase().replace(/\/+$/, '');
  }
}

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
    last_ping_at: siteDoc.lastPingAt ? siteDoc.lastPingAt.toISOString() : (siteDoc.last_ping_at || null),
    last_status: siteDoc.lastStatus !== undefined ? siteDoc.lastStatus : (siteDoc.last_status || null),
    consecutive_fails: siteDoc.consecutiveFails !== undefined ? siteDoc.consecutiveFails : (siteDoc.consecutive_fails || 0),
    uptime_24h: uptime24h,
    recent_pings: recentPings,
    created_at: siteDoc.createdAt ? siteDoc.createdAt.toISOString() : (siteDoc.created_at || null),
  };
}

// Calculate 24h uptime percentage for a site
async function calculateUptime24h(siteId) {
  try {
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const pings = await Ping.find({
      siteId,
      createdAt: { $gte: twentyFourHoursAgo },
    }).lean();

    if (pings.length === 0) return 100.0;
    const okPings = pings.filter(p => p.ok === 1).length;
    return Number(((okPings / pings.length) * 100).toFixed(1));
  } catch (err) {
    return 100.0;
  }
}

// GET /api/sites - List all sites belonging to the authenticated user
router.get('/', async (req, res, next) => {
  try {
    const userId = getUserId(req.user);
    const sites = await Site.find({ userId }).sort({ createdAt: -1 });

    const formattedSites = await Promise.all(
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

    res.json({ sites: formattedSites });
  } catch (err) {
    next(err);
  }
});

// GET /api/sites/:id - Get single site with telemetry history
router.get('/:id', async (req, res, next) => {
  try {
    const userId = getUserId(req.user);
    const site = await Site.findOne({ _id: req.params.id, userId });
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

// POST /api/sites - Create new site (locked per user to prevent quota bypass race condition)
router.post('/', validateBody(createSiteSchema), async (req, res, next) => {
  try {
    const userId = getUserId(req.user);
    const userIdStr = getUserIdString(req.user);
    return await withUserLock(userIdStr, async () => {
      const { name, url, interval_min = 10, active_from = null, active_to = null, auto_verify = false } = req.body;

      // Check 5 sites limit
      const count = await Site.countDocuments({ userId });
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

      // Check opt-out domain blocklist
      try {
        const parsedHost = new URL(url).hostname;
        const isBlocked = await Blocklist.isDomainBlocked(parsedHost);
        if (isBlocked) {
          return res.status(400).json({
            error: `Domain "${parsedHost}" is blocked from monitoring per the domain owner's opt-out request.`,
          });
        }
      } catch (urlErr) {
        return res.status(400).json({ error: 'Invalid URL provided.' });
      }

      // Check for duplicate URL in user's account
      const normalizedTarget = normalizeSiteUrl(url);
      const userSites = await Site.find({ userId });
      const duplicateSite = userSites.find(
        (s) => normalizeSiteUrl(s.url) === normalizedTarget
      );
      if (duplicateSite) {
        return res.status(400).json({
          error: `You are already monitoring this URL under the name "${duplicateSite.name}". Please edit that monitor instead of creating a duplicate.`,
        });
      }

      // Generate unique verification token
      const verifyToken = `sleepnot_${crypto.randomBytes(16).toString('hex')}`;

      let isVerified = false;
      let initialStatus = null;
      let initialPingAt = null;

      if (auto_verify) {
        try {
          const testRes = await fetchSafe(url, {
            timeoutMs: 15000,
            maxRedirects: 3,
            userAgent: 'Sleepnot/1.0',
          });
          if (testRes.statusCode < 500) {
            isVerified = true;
            initialStatus = testRes.statusCode;
            initialPingAt = new Date();
          }
        } catch (e) {
          // If initial test times out, leave unverified for manual reachability test
        }
      }

      const newSite = await Site.create({
        userId,
        name,
        url,
        intervalMin: interval_min,
        active: true,
        verified: isVerified,
        verifyToken,
        activeFrom: active_from || null,
        activeTo: active_to || null,
        lastStatus: initialStatus,
        lastPingAt: initialPingAt,
        consecutiveFails: 0,
        alertSent: false,
      });

      return res.status(201).json({
        message: 'Site created. Please verify ownership to start monitoring.',
        site: formatSiteJson(newSite),
        verification_instructions: {
          url_to_create: `${url.replace(/\/+$/, '')}/sleepnot-verify`,
          expected_token: verifyToken,
          method: 'GET',
          note: 'Make this URL return the plain text token or JSON with this token.',
        },
      });
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/sites/:id - Update site
router.put('/:id', validateBody(updateSiteSchema), async (req, res, next) => {
  try {
    const userId = getUserId(req.user);
    const site = await Site.findOne({ _id: req.params.id, userId });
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

      try {
        const parsedHost = new URL(url).hostname;
        const isBlocked = await Blocklist.isDomainBlocked(parsedHost);
        if (isBlocked) {
          return res.status(400).json({
            error: `Domain "${parsedHost}" is blocked from monitoring per the domain owner's opt-out request.`,
          });
        }
      } catch (urlErr) {
        return res.status(400).json({ error: 'Invalid URL provided.' });
      }

      // Check for duplicate URL in user's account
      const normalizedTarget = normalizeSiteUrl(url);
      const userSites = await Site.find({ userId });
      const duplicateSite = userSites.find(
        (s) => normalizeSiteUrl(s.url) === normalizedTarget && s._id.toString() !== site._id.toString()
      );
      if (duplicateSite) {
        return res.status(400).json({
          error: `You are already monitoring this URL under the name "${duplicateSite.name}".`,
        });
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
    const userId = getUserId(req.user);
    const site = await Site.findOne({ _id: req.params.id, userId });
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    site.active = !site.active;
    await site.save();

    res.json({
      message: site.active ? 'Site monitoring resumed' : 'Site monitoring paused',
      active: site.active ? 1 : 0,
      site: formatSiteJson(site),
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/sites/:id - Delete site & all ping history
router.delete('/:id', async (req, res, next) => {
  try {
    const userId = getUserId(req.user);
    const site = await Site.findOne({ _id: req.params.id, userId });
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    await Ping.deleteMany({ siteId: site._id });
    await Site.deleteOne({ _id: site._id });

    res.json({
      message: `Site "${site.name}" and all ping records deleted successfully.`,
      deleted_id: site._id.toString(),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/sites/:id/verify - Verify ownership by fetching /sleepnot-verify on target
router.post('/:id/verify', verifyLimiter, async (req, res, next) => {
  try {
    const userId = getUserId(req.user);
    const site = await Site.findOne({ _id: req.params.id, userId });
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    if (site.verified) {
      return res.json({
        message: 'Site is already verified.',
        verified: 1,
        site: formatSiteJson(site),
      });
    }

    try {
      const parsedHost = new URL(site.url).hostname;
      const isBlocked = await Blocklist.isDomainBlocked(parsedHost);
      if (isBlocked) {
        return res.status(400).json({
          error: `Domain "${parsedHost}" is blocked from monitoring per the domain owner's opt-out request.`,
        });
      }
    } catch (e) {}

    // Method 2 (Industry Standard): Zero-code direct reachability test
    const isReachabilityMode = req.body?.mode === 'reachability' || req.query?.mode === 'reachability';

    if (isReachabilityMode) {
      let pingRes;
      try {
        pingRes = await fetchSafe(site.url, {
          timeoutMs: 65000,
          maxRedirects: 3,
          userAgent: 'Sleepnot/1.0',
        });
      } catch (reachErr) {
        return res.status(400).json({
          error: `Could not reach "${site.url}": ${reachErr.message}`,
          details: 'Please ensure your app is deployed and publicly accessible. If sleeping on Render, allow up to 60s for cold boot.',
        });
      }

      if (pingRes.statusCode >= 500) {
        return res.status(400).json({
          error: `Target server returned HTTP ${pingRes.statusCode} error during reachability test.`,
          details: 'Please check your application logs to ensure your server handles GET requests without crashing.',
        });
      }

      site.verified = true;
      site.lastStatus = pingRes.statusCode;
      site.lastPingAt = new Date();
      site.consecutiveFails = 0;
      site.alertSent = false;
      await site.save();

      return res.json({
        message: 'Site connectivity verified successfully! Keep-alive monitoring is active.',
        verified: 1,
        reachability_status: pingRes.statusCode,
        response_ms: pingRes.responseMs,
        site: formatSiteJson(site),
      });
    }

    const baseUrl = site.url.replace(/\/+$/, '');
    const candidateUrls = [
      `${baseUrl}/sleepnot-verify`,
      `${baseUrl}/.well-known/sleepnot-verify.txt`,
      `${baseUrl}/sleepnot-verify.txt`,
      site.url, // Homepage check for <meta name="sleepnot-verify" content="...">
    ];

    let tokenFound = false;
    let lastStatusCode = null;
    let lastSnippet = '';

    for (const testUrl of candidateUrls) {
      try {
        const verifyResponse = await fetchSafe(testUrl, {
          timeoutMs: 65000,
          maxRedirects: 3,
          userAgent: 'Sleepnot/1.0',
        });
        lastStatusCode = verifyResponse.statusCode;
        if (verifyResponse.statusCode === 200 && checkTokenMatch(verifyResponse.body, site.verifyToken)) {
          tokenFound = true;
          break;
        } else if (verifyResponse.statusCode === 200 && !lastSnippet) {
          lastSnippet = (verifyResponse.body || '').slice(0, 100);
        }
      } catch (fetchErr) {
        // Continue to next fallback URL candidate
      }
    }

    if (!tokenFound) {
      return res.status(400).json({
        error: 'Verification token mismatch or endpoint unreachable.',
        expected_token: site.verifyToken,
        last_status: lastStatusCode,
        received_snippet: lastSnippet || undefined,
        instructions: `Please ensure your deployment exposes "${site.verifyToken}" via route (GET ${baseUrl}/sleepnot-verify), static file (GET ${baseUrl}/.well-known/sleepnot-verify.txt), or homepage meta tag (<meta name="sleepnot-verify" content="${site.verifyToken}">).`,
      });
    }

    site.verified = true;
    site.lastStatus = 200;
    site.lastPingAt = new Date();
    site.consecutiveFails = 0;
    site.alertSent = false;
    await site.save();

    res.json({
      message: 'Site ownership verified successfully! Keep-alive monitoring is now active.',
      verified: 1,
      site: formatSiteJson(site),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/sites/:id/ping-now - Manually trigger an immediate ping (strictly requires verification)
router.post('/:id/ping-now', pingNowLimiter, async (req, res, next) => {
  try {
    const userId = getUserId(req.user);
    const site = await Site.findOne({ _id: req.params.id, userId }).populate('userId', 'email');
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    // DoS / Abuse Prevention: Unverified sites cannot be manually pinged!
    if (!site.verified) {
      return res.status(400).json({
        error: 'Cannot ping an unverified site. Ownership verification is required before pings can be sent.',
      });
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
      ping: {
        status: pingResult.status,
        response_ms: pingResult.responseMs,
        ok: pingResult.ok,
        created_at: new Date().toISOString(),
      },
      site: formatSiteJson(updatedSite, uptime24h, formattedPings),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
