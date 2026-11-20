const express = require('express');
const crypto = require('crypto');
const { z } = require('zod');
const { getDb } = require('../db/db');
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

// Helper to compute 24h uptime percentage
function calculateUptime24h(db, siteId) {
  const row = db.prepare(`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN ok = 1 THEN 1 ELSE 0 END) as successful
    FROM pings
    WHERE site_id = ? AND created_at >= datetime('now', '-24 hours')
  `).get(siteId);

  if (!row || row.total === 0) {
    return 100.0; // default 100% if newly created
  }
  return Number(((row.successful / row.total) * 100).toFixed(1));
}

// GET /api/sites - List all user sites
router.get('/', (req, res, next) => {
  try {
    const db = getDb();
    const sites = db.prepare(`
      SELECT * FROM sites WHERE user_id = ? ORDER BY created_at DESC
    `).all(req.user.id);

    const enrichedSites = sites.map(site => {
      const uptime24h = calculateUptime24h(db, site.id);
      const recentPings = db.prepare(`
        SELECT id, status_code, response_ms, ok, created_at
        FROM pings
        WHERE site_id = ?
        ORDER BY created_at DESC
        LIMIT 10
      `).all(site.id);

      return {
        ...site,
        uptime_24h: uptime24h,
        recent_pings: recentPings.reverse(), // ascending for mini charts
      };
    });

    res.json({ sites: enrichedSites });
  } catch (err) {
    next(err);
  }
});

// GET /api/sites/:id - Get single site with last 50 pings
router.get('/:id', (req, res, next) => {
  try {
    const db = getDb();
    const site = db.prepare('SELECT * FROM sites WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);

    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    const uptime24h = calculateUptime24h(db, site.id);
    const pings = db.prepare(`
      SELECT id, status_code, response_ms, ok, created_at
      FROM pings
      WHERE site_id = ?
      ORDER BY created_at DESC
      LIMIT 50
    `).all(site.id);

    res.json({
      site: {
        ...site,
        uptime_24h: uptime24h,
        pings: pings.reverse(), // ascending for chart display
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/sites - Create new site
router.post('/', validateBody(createSiteSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const { name, url, interval_min = 10, active_from = null, active_to = null } = req.body;

    // Check 5 sites limit
    const countRow = db.prepare('SELECT COUNT(*) as count FROM sites WHERE user_id = ?').get(req.user.id);
    if (countRow.count >= 5) {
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

    const insert = db.prepare(`
      INSERT INTO sites (user_id, name, url, interval_min, active, verified, verify_token, active_from, active_to, consecutive_fails)
      VALUES (?, ?, ?, ?, 1, 0, ?, ?, ?, 0)
    `);

    const result = insert.run(
      req.user.id,
      name,
      url,
      interval_min,
      verifyToken,
      active_from || null,
      active_to || null
    );

    const newSite = db.prepare('SELECT * FROM sites WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json({
      message: 'Site added successfully. Please verify ownership to begin monitoring.',
      site: {
        ...newSite,
        uptime_24h: 100.0,
        recent_pings: [],
      },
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
    const db = getDb();
    const site = db.prepare('SELECT * FROM sites WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    const { name, url, interval_min, active_from, active_to } = req.body;
    let newVerified = site.verified;
    let newVerifyToken = site.verify_token;

    // If URL changed, validate SSRF and require re-verification
    if (url && url !== site.url) {
      try {
        await validateUrlForSSRF(url);
      } catch (ssrfErr) {
        return res.status(400).json({ error: `SSRF check failed: ${ssrfErr.message}` });
      }
      newVerified = 0; // reset verification status
      newVerifyToken = `sleepnot_${crypto.randomBytes(16).toString('hex')}`;
    }

    const updatedName = name !== undefined ? name : site.name;
    const updatedUrl = url !== undefined ? url : site.url;
    const updatedInterval = interval_min !== undefined ? interval_min : site.interval_min;
    const updatedFrom = active_from !== undefined ? active_from : site.active_from;
    const updatedTo = active_to !== undefined ? active_to : site.active_to;

    db.prepare(`
      UPDATE sites
      SET name = ?, url = ?, interval_min = ?, active_from = ?, active_to = ?, verified = ?, verify_token = ?
      WHERE id = ? AND user_id = ?
    `).run(
      updatedName,
      updatedUrl,
      updatedInterval,
      updatedFrom || null,
      updatedTo || null,
      newVerified,
      newVerifyToken,
      site.id,
      req.user.id
    );

    const updatedSite = db.prepare('SELECT * FROM sites WHERE id = ?').get(site.id);

    res.json({
      message: 'Site updated successfully',
      site: updatedSite,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/sites/:id/toggle - Pause / resume site
router.patch('/:id/toggle', (req, res, next) => {
  try {
    const db = getDb();
    const site = db.prepare('SELECT * FROM sites WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    const newActiveState = site.active ? 0 : 1;
    db.prepare('UPDATE sites SET active = ? WHERE id = ?').run(newActiveState, site.id);

    res.json({
      message: newActiveState ? 'Site monitoring resumed' : 'Site monitoring paused',
      active: newActiveState,
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/sites/:id - Delete site
router.delete('/:id', (req, res, next) => {
  try {
    const db = getDb();
    const site = db.prepare('SELECT * FROM sites WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    db.prepare('DELETE FROM sites WHERE id = ?').run(site.id);
    res.json({ message: 'Site deleted successfully' });
  } catch (err) {
    next(err);
  }
});

// POST /api/sites/:id/verify - Verify ownership
router.post('/:id/verify', async (req, res, next) => {
  try {
    const db = getDb();
    const site = db.prepare('SELECT * FROM sites WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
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
    // Path 1: Append /sleepnot-verify to the provided url
    const checkUrl1 = `${site.url.replace(/\/+$/, '')}/sleepnot-verify`;
    // Path 2: Origin root /sleepnot-verify if site.url had a subpath
    const checkUrl2 = `${urlObj.origin}/sleepnot-verify`;

    const candidates = [checkUrl1];
    if (checkUrl1 !== checkUrl2) {
      candidates.push(checkUrl2);
    }

    let verificationSuccess = false;
    let lastError = null;
    let testedUrl = '';

    for (const testUrl of candidates) {
      testedUrl = testUrl;
      try {
        const response = await fetchSafe(testUrl, { timeoutMs: 15000 });
        if (response.statusCode >= 200 && response.statusCode < 400) {
          // Check if token exists in response body
          if (response.body && response.body.includes(site.verify_token)) {
            verificationSuccess = true;
            break;
          } else {
            lastError = `Target returned status ${response.statusCode}, but the response body did not contain token "${site.verify_token}". Received: "${response.body.slice(0, 100)}..."`;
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
          expected_token: site.verify_token,
        },
      });
    }

    // Verification succeeded
    db.prepare('UPDATE sites SET verified = 1, consecutive_fails = 0 WHERE id = ?').run(site.id);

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
    const db = getDb();
    const site = db.prepare(`
      SELECT s.*, u.email as user_email
      FROM sites s
      JOIN users u ON s.user_id = u.id
      WHERE s.id = ? AND s.user_id = ?
    `).get(req.params.id, req.user.id);

    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    const pingResult = await pingSite(site);

    const updatedSite = db.prepare('SELECT * FROM sites WHERE id = ?').get(site.id);
    const uptime24h = calculateUptime24h(db, site.id);
    const pings = db.prepare(`
      SELECT id, status_code, response_ms, ok, created_at
      FROM pings
      WHERE site_id = ?
      ORDER BY created_at DESC
      LIMIT 10
    `).all(site.id);

    res.json({
      message: 'Ping executed',
      result: pingResult,
      site: {
        ...updatedSite,
        uptime_24h: uptime24h,
        recent_pings: pings.reverse(),
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
