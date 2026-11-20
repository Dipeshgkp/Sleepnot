const { Site, Ping } = require('../models');
const { fetchSafe } = require('./fetchSafe');
const { sendSiteDownAlert, sendSiteRecoveredAlert } = require('./email.service');

/**
 * Pings a single site safely, records the result in MongoDB,
 * updates site status, and manages email alert transitions.
 */
async function pingSite(site) {
  const siteId = site._id || site.id;
  let statusCode = 0;
  let responseMs = 0;
  let ok = 0;
  let errorMessage = null;

  try {
    const result = await fetchSafe(site.url, {
      timeoutMs: 30000,
      maxRedirects: 3,
      userAgent: 'Sleepnot/1.0',
    });

    statusCode = result.statusCode;
    responseMs = result.responseMs;
    // Mark ok if status is 2xx or 3xx
    ok = (statusCode >= 200 && statusCode < 400) ? 1 : 0;
  } catch (err) {
    errorMessage = err.message;
    responseMs = err.responseMs || 30000;
    if (err.message && err.message.includes('timed out')) {
      statusCode = 504; // Gateway Timeout
    } else if (err.message && err.message.includes('SSRF protection')) {
      statusCode = 403; // Blocked
    } else {
      statusCode = 502; // Bad Gateway / Network error
    }
    ok = 0;
  }

  // Record ping document in MongoDB
  try {
    await Ping.create({
      siteId: siteId,
      statusCode,
      responseMs,
      ok,
      createdAt: new Date(),
    });
  } catch (dbErr) {
    console.error(`[Ping Service] Failed to save ping for site ${siteId}:`, dbErr.message);
  }

  // Update site status and handle alert states
  try {
    const currentAlertSent = Boolean(site.alertSent || site.alert_sent);
    const currentFails = Number(site.consecutiveFails !== undefined ? site.consecutiveFails : (site.consecutive_fails || 0));

    if (ok === 1) {
      const shouldSendRecovery = currentAlertSent;

      await Site.updateOne(
        { _id: siteId },
        {
          $set: {
            lastPingAt: new Date(),
            lastStatus: statusCode,
            consecutiveFails: 0,
            alertSent: false,
          },
        }
      );

      if (shouldSendRecovery && site.user_email && site.user_alert_pref !== false) {
        sendSiteRecoveredAlert(
          { ...site, last_status: statusCode },
          site.user_email,
          responseMs
        ).catch(err => console.error('[Ping Service] Recovery alert error:', err));
      }
    } else {
      const newFails = currentFails + 1;
      const shouldSendDownAlert = newFails >= 3 && !currentAlertSent;

      await Site.updateOne(
        { _id: siteId },
        {
          $set: {
            lastPingAt: new Date(),
            lastStatus: statusCode,
            consecutiveFails: newFails,
            ...(shouldSendDownAlert ? { alertSent: true } : {}),
          },
        }
      );

      if (shouldSendDownAlert && site.user_email && site.user_alert_pref !== false) {
        sendSiteDownAlert(
          { ...site, last_status: statusCode, consecutive_fails: newFails },
          site.user_email
        ).catch(err => console.error('[Ping Service] Down alert error:', err));
      }
    }
  } catch (updateErr) {
    console.error(`[Ping Service] Failed to update site status for site ${siteId}:`, updateErr.message);
  }

  return {
    siteId: siteId.toString(),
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
