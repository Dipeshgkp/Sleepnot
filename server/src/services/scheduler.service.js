const cron = require('node-cron');
const pLimitModule = require('p-limit');
const pLimit = pLimitModule.default || pLimitModule;
const { Site, Ping, Blocklist } = require('../models');
const { pingSite } = require('./ping.service');
const { fetchSafe } = require('./fetchSafe');
const config = require('../config/env');

// Concurrency limit: 20 simultaneous pings
const limit = pLimit(20);

// In-memory cache to prevent pinging the same domain more than once every 5 minutes
const domainLastPingMap = new Map();

/**
 * Format current date to "HH:MM"
 */
function getCurrentTimeString(date = new Date()) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Checks if current time is within active hours window.
 */
function isWithinActiveHours(currentTime, activeFrom, activeTo) {
  if (!activeFrom || !activeTo) return true;

  if (activeFrom <= activeTo) {
    return currentTime >= activeFrom && currentTime <= activeTo;
  } else {
    // Crosses midnight (e.g., 22:00 to 06:00)
    return currentTime >= activeFrom || currentTime <= activeTo;
  }
}

/**
 * Extracts hostname from URL safely.
 */
function getHostname(rawUrl) {
  try {
    return new URL(rawUrl).hostname.toLowerCase();
  } catch (e) {
    return null;
  }
}

/**
 * Core cycle: finds sites that are due and triggers pings concurrently.
 */
async function runPingCycle() {
  const now = Date.now();
  const currentTimeStr = getCurrentTimeString();

  // Clean in-memory domain cache older than 10 minutes
  for (const [domain, lastTime] of domainLastPingMap.entries()) {
    if (now - lastTime > 10 * 60 * 1000) {
      domainLastPingMap.delete(domain);
    }
  }

  // 1. Fetch all active and verified sites with owner emails and alert preferences from MongoDB
  const candidates = await Site.find({ active: true, verified: true }).populate('userId', 'email alertPreferences');

  if (candidates.length === 0) {
    return;
  }

  // Fetch opt-out blocklist once per cycle (1 DB query instead of N queries)
  const blockedDomainSet = await Blocklist.getBlockedDomainSet();

  // Sort candidates by overdue urgency (elapsed / interval) descending
  // Sites closest to or past their timeout (especially 14-min interval sites) get prioritized
  // so a 5-min site on the same domain cannot starve a 14-min site.
  candidates.sort((a, b) => {
    const intA = a.intervalMin || a.interval_min || 10;
    const intB = b.intervalMin || b.interval_min || 10;
    const lastA = (a.lastPingAt || a.last_ping_at) ? new Date(a.lastPingAt || a.last_ping_at).getTime() : 0;
    const lastB = (b.lastPingAt || b.last_ping_at) ? new Date(b.lastPingAt || b.last_ping_at).getTime() : 0;
    const ratioA = lastA === 0 ? Infinity : (now - lastA) / (intA * 60000);
    const ratioB = lastB === 0 ? Infinity : (now - lastB) / (intB * 60000);
    return ratioB - ratioA;
  });

  const sitesToPing = [];

  for (const site of candidates) {
    // Check active hours
    const activeFrom = site.activeFrom || site.active_from;
    const activeTo = site.activeTo || site.active_to;
    if (!isWithinActiveHours(currentTimeStr, activeFrom, activeTo)) {
      continue;
    }

    // Check interval due time
    const intervalMin = site.intervalMin || site.interval_min || 10;
    const lastPing = site.lastPingAt || site.last_ping_at;
    if (lastPing) {
      const lastPingTime = new Date(lastPing).getTime();
      const minutesElapsed = (now - lastPingTime) / 60000;
      // Buffer by 30 seconds (0.5m) to prevent cron timing drift from skipping a cycle
      if (minutesElapsed < (intervalMin - 0.5)) {
        continue;
      }
    }

    // Check domain rate limit (once per 5 minutes per domain)
    const hostname = getHostname(site.url);
    if (!hostname) continue;

    // Check if domain is on the opt-out blocklist (O(L) in-memory Set lookup)
    if (Blocklist.isHostnameInSet(hostname, blockedDomainSet)) {
      continue;
    }

    // Check in-memory map or persist across restarts by inspecting DB lastPingAt
    let domainLastPing = domainLastPingMap.get(hostname);
    if (domainLastPing === undefined) {
      // Find the most recent lastPingAt among all candidate sites sharing this domain in the DB
      const sameDomainSites = candidates.filter(s => getHostname(s.url) === hostname && (s.lastPingAt || s.last_ping_at));
      if (sameDomainSites.length > 0) {
        domainLastPing = Math.max(...sameDomainSites.map(s => new Date(s.lastPingAt || s.last_ping_at).getTime()));
        domainLastPingMap.set(hostname, domainLastPing);
      }
    }

    if (domainLastPing && (now - domainLastPing) < 5 * 60 * 1000) {
      // Domain was pinged within the last 5 minutes, skip for now
      continue;
    }

    // Site is due!
    sitesToPing.push(site);
    // Mark domain as pinged immediately
    domainLastPingMap.set(hostname, now);
  }

  if (sitesToPing.length === 0) {
    return;
  }

  console.log(`[Scheduler] Dispatching ${sitesToPing.length} due site ping(s) (concurrency: 20)...`);

  // Execute pings with p-limit
  const pingPromises = sitesToPing.map(site => {
    return limit(async () => {
      try {
        const pingPayload = {
          ...site.toObject(),
          _id: site._id,
          id: site._id.toString(),
          user_email: site.userId ? site.userId.email : null,
          user_alert_pref: site.userId?.alertPreferences?.downRecoveryEmails !== false,
        };
        const result = await pingSite(pingPayload);
        console.log(`[Ping] Site "${site.name}" (${site.url}) => Status: ${result.statusCode}, Time: ${result.responseMs}ms, OK: ${result.ok}`);
      } catch (err) {
        console.error(`[Ping] Error pinging site ${site.name}:`, err.message);
      }
    });
  });

  await Promise.all(pingPromises);
}

/**
 * Self-ping keep-alive task:
 * Pings own public /api/health every 10 minutes to prevent Render free-tier sleep.
 */
async function runSelfPing() {
  const targetUrl = config.APP_URL || process.env.RENDER_EXTERNAL_URL || config.SELF_PING_URL;
  if (!targetUrl) {
    return;
  }

  try {
    const healthUrl = `${targetUrl.replace(/\/+$/, '')}/api/health`;
    const response = await fetchSafe(healthUrl, {
      timeoutMs: 10000,
      userAgent: 'Sleepnot/1.0',
    });
    console.log(`[Self-Ping] Successfully pinged ${healthUrl} => Status: ${response.statusCode} in ${response.responseMs}ms (Sleepnot is awake!)`);
  } catch (err) {
    console.warn(`[Self-Ping] Self-ping to ${targetUrl}/api/health failed:`, err.message);
  }
}

/**
 * Daily cleanup job: MongoDB TTL index auto-deletes pings,
 * but this serves as an additional fallback pruning check.
 */
async function runDailyCleanup() {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const result = await Ping.deleteMany({ createdAt: { $lt: sevenDaysAgo } });
    if (result.deletedCount > 0) {
      console.log(`[Scheduler] Daily ping log cleanup: pruned ${result.deletedCount} entries older than 7 days.`);
    }
  } catch (err) {
    console.error('[Scheduler] Error during daily cleanup:', err.message);
  }
}

let pingCronJob = null;
let cleanupCronJob = null;
let selfPingCronJob = null;

function startScheduler() {
  if (pingCronJob) return;

  console.log('[Scheduler] Starting ping scheduler (runs every minute: * * * * *)...');
  pingCronJob = cron.schedule('* * * * *', () => {
    runPingCycle().catch(err => {
      console.error('[Scheduler] Error in ping cycle execution:', err.message);
    });
  });

  // Self-ping cron: runs every 10 minutes (*/10 * * * *) to prevent Render from sleeping
  const selfPingTarget = config.APP_URL || process.env.RENDER_EXTERNAL_URL || config.SELF_PING_URL;
  if (selfPingTarget) {
    console.log(`[Scheduler] Scheduling 10-minute self-ping keep-alive to ${selfPingTarget.replace(/\/+$/, '')}/api/health (*/10 * * * *)...`);
    selfPingCronJob = cron.schedule('*/10 * * * *', () => {
      runSelfPing().catch(err => {
        console.error('[Scheduler] Error in self-ping task:', err.message);
      });
    });
  } else {
    console.log('[Scheduler] Self-ping keep-alive inactive (APP_URL or RENDER_EXTERNAL_URL not set).');
  }

  // Run cleanup once daily at midnight (0 0 * * *)
  cleanupCronJob = cron.schedule('0 0 * * *', () => {
    runDailyCleanup().catch(() => {});
  });
}

function stopScheduler() {
  if (pingCronJob) {
    pingCronJob.stop();
    pingCronJob = null;
  }
  if (cleanupCronJob) {
    cleanupCronJob.stop();
    cleanupCronJob = null;
  }
  if (selfPingCronJob) {
    selfPingCronJob.stop();
    selfPingCronJob = null;
  }
  console.log('[Scheduler] Ping scheduler stopped.');
}

module.exports = {
  startScheduler,
  stopScheduler,
  runPingCycle,
  runSelfPing,
  runDailyCleanup,
  isWithinActiveHours,
  domainLastPingMap,
};
