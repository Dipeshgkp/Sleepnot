const cron = require('node-cron');
const pLimitModule = require('p-limit');
const pLimit = pLimitModule.default || pLimitModule;
const { getDb } = require('../db/db');
const { pingSite } = require('./ping.service');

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
  const db = getDb();
  const now = Date.now();
  const currentTimeStr = getCurrentTimeString();

  // Clean in-memory domain cache older than 10 minutes
  for (const [domain, lastTime] of domainLastPingMap.entries()) {
    if (now - lastTime > 10 * 60 * 1000) {
      domainLastPingMap.delete(domain);
    }
  }

  // 1. Fetch all active and verified sites along with owner emails
  const candidates = db.prepare(`
    SELECT s.*, u.email as user_email
    FROM sites s
    JOIN users u ON s.user_id = u.id
    WHERE s.active = 1 AND s.verified = 1
  `).all();

  if (candidates.length === 0) {
    return;
  }

  const sitesToPing = [];

  for (const site of candidates) {
    // Check active hours
    if (!isWithinActiveHours(currentTimeStr, site.active_from, site.active_to)) {
      continue;
    }

    // Check interval due time
    if (site.last_ping_at) {
      const lastPingTime = new Date(site.last_ping_at + 'Z').getTime(); // sqlite UTC
      const minutesElapsed = (now - lastPingTime) / 60000;
      // Buffer by 20 seconds to prevent drift issues
      if (minutesElapsed < (site.interval_min - 0.33)) {
        continue;
      }
    }

    // Check domain rate limit (once per 5 minutes per domain)
    const hostname = getHostname(site.url);
    if (!hostname) continue;

    const domainLastPing = domainLastPingMap.get(hostname);
    if (domainLastPing && (now - domainLastPing) < 5 * 60 * 1000) {
      // Domain was pinged within the last 5 minutes, skip for now
      continue;
    }

    // Site is due!
    sitesToPing.push(site);
    // Mark domain as pinged immediately so subsequent sites for same domain wait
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
        const result = await pingSite(site);
        console.log(`[Ping] Site "${site.name}" (${site.url}) => Status: ${result.statusCode}, Time: ${result.responseMs}ms, OK: ${result.ok}`);
      } catch (err) {
        console.error(`[Ping] Error pinging site ${site.name}:`, err.message);
      }
    });
  });

  await Promise.all(pingPromises);
}

/**
 * Daily cleanup job: deletes pings older than 7 days.
 */
function runDailyCleanup() {
  try {
    const db = getDb();
    const result = db.prepare(`
      DELETE FROM pings WHERE created_at < datetime('now', '-7 days')
    `).run();
    console.log(`[Scheduler] Daily ping log cleanup: pruned ${result.changes} entries older than 7 days.`);
  } catch (err) {
    console.error('[Scheduler] Error during daily cleanup:', err);
  }
}

let pingCronJob = null;
let cleanupCronJob = null;

function startScheduler() {
  if (pingCronJob) return;

  console.log('[Scheduler] Starting ping scheduler (runs every minute: * * * * *)...');
  // Run every minute
  pingCronJob = cron.schedule('* * * * *', () => {
    runPingCycle().catch(err => {
      console.error('[Scheduler] Error in ping cycle execution:', err);
    });
  });

  // Run cleanup once daily at midnight (0 0 * * *)
  cleanupCronJob = cron.schedule('0 0 * * *', () => {
    runDailyCleanup();
  });

  // Also run cleanup immediately on startup
  runDailyCleanup();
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
  console.log('[Scheduler] Ping scheduler stopped.');
}

module.exports = {
  startScheduler,
  stopScheduler,
  runPingCycle,
  runDailyCleanup,
  isWithinActiveHours,
  domainLastPingMap,
};
