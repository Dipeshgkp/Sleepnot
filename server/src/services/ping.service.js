const { getDb } = require('../db/db');
const { fetchSafe } = require('./fetchSafe');
const { sendSiteDownAlert, sendSiteRecoveredAlert } = require('./email.service');

/**
 * Pings a single site safely, records the result in the database,
 * updates site status, and manages email alert transitions.
 */
async function pingSite(site) {
  const db = getDb();
  let statusCode = 0;
  let responseMs = 0;
  let ok = 0;
  let errorMessage = null;

  try {
    const result = await fetchSafe(site.url, {
      timeoutMs: 30000,
      maxRedirects: 3,
      userAgent: 'WakeUpBot/1.0',
    });

    statusCode = result.statusCode;
    responseMs = result.responseMs;
    // Mark ok if status is 2xx or 3xx
    ok = (statusCode >= 200 && statusCode < 400) ? 1 : 0;
  } catch (err) {
    errorMessage = err.message;
    responseMs = err.responseMs || 30000;
    // If timeout or network error
    if (err.message && err.message.includes('timed out')) {
      statusCode = 504; // Gateway Timeout
    } else if (err.message && err.message.includes('SSRF protection')) {
      statusCode = 403; // Blocked
    } else {
      statusCode = 502; // Bad Gateway / Network error
    }
    ok = 0;
  }

  // Record ping record
  try {
    db.prepare(`
      INSERT INTO pings (site_id, status_code, response_ms, ok, created_at)
      VALUES (?, ?, ?, ?, datetime('now'))
    `).run(site.id, statusCode, responseMs, ok);
  } catch (dbErr) {
    console.error(`[Ping Service] Failed to save ping for site ${site.id}:`, dbErr.message);
  }

  // Update site status and handle alert states
  try {
    if (ok === 1) {
      // Was site down with an alert previously sent?
      const shouldSendRecovery = site.alert_sent === 1;

      db.prepare(`
        UPDATE sites
        SET last_ping_at = datetime('now'),
            last_status = ?,
            consecutive_fails = 0,
            alert_sent = 0
        WHERE id = ?
      `).run(statusCode, site.id);

      if (shouldSendRecovery && site.user_email) {
        // Send recovery alert asynchronously
        sendSiteRecoveredAlert(
          { ...site, last_status: statusCode },
          site.user_email,
          responseMs
        ).catch(err => console.error('[Ping Service] Recovery alert error:', err));
      }
    } else {
      const newFails = (site.consecutive_fails || 0) + 1;
      const shouldSendDownAlert = newFails >= 3 && site.alert_sent === 0;
      const newAlertSent = shouldSendDownAlert ? 1 : site.alert_sent;

      db.prepare(`
        UPDATE sites
        SET last_ping_at = datetime('now'),
            last_status = ?,
            consecutive_fails = ?,
            alert_sent = ?
        WHERE id = ?
      `).run(statusCode, newFails, newAlertSent, site.id);

      if (shouldSendDownAlert && site.user_email) {
        // Send down alert asynchronously
        sendSiteDownAlert(
          { ...site, last_status: statusCode, consecutive_fails: newFails },
          site.user_email
        ).catch(err => console.error('[Ping Service] Down alert error:', err));
      }
    }
  } catch (updateErr) {
    console.error(`[Ping Service] Failed to update site status for site ${site.id}:`, updateErr.message);
  }

  return {
    siteId: site.id,
    url: site.url,
    statusCode,
    responseMs,
    ok,
    error: errorMessage,
  };
}

module.exports = {
  pingSite,
};
