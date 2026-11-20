const nodemailer = require('nodemailer');
const config = require('../config/env');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  try {
    if (config.SMTP_HOST && config.SMTP_USER) {
      transporter = nodemailer.createTransport({
        host: config.SMTP_HOST,
        port: config.SMTP_PORT,
        secure: config.SMTP_PORT === 465,
        auth: {
          user: config.SMTP_USER,
          pass: config.SMTP_PASS,
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });
    }
  } catch (err) {
    console.error('[Email Service] Failed to initialize SMTP transporter:', err.message);
    transporter = null;
  }
  return transporter;
}

/**
 * Sends an email alert. Falls back to console log if SMTP is not configured.
 */
async function sendAlertEmail({ to, subject, html, text }) {
  const mailer = getTransporter();

  if (!mailer) {
    console.log('\n======================================================');
    console.log(' [Email Service Mock/Fallback] Alert Dispatched:');
    console.log(` To: ${to}`);
    console.log(` Subject: ${subject}`);
    console.log(` Body Preview: ${text || html.replace(/<[^>]*>?/gm, '').slice(0, 150)}...`);
    console.log('======================================================\n');
    return { mock: true, sent: true };
  }

  try {
    const info = await mailer.sendMail({
      from: config.SMTP_FROM,
      to,
      subject,
      text,
      html,
    });
    console.log(`[Email Service] Alert email sent to ${to}: ${info.messageId}`);
    return { mock: false, sent: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[Email Service] Failed to send email to ${to}:`, err.message);
    return { error: err.message, sent: false };
  }
}

/**
 * Send site down alert (triggered after 3 consecutive failures).
 */
async function sendSiteDownAlert(site, userEmail) {
  const subject = `🚨 [Sleepnot Alert] Site Down: ${site.name}`;
  const text = `Alert: Your site "${site.name}" (${site.url}) has failed 3 consecutive keep-alive pings.\nLast Status Code: ${site.last_status || 'Connection Error/Timeout'}\nTime: ${new Date().toUTCString()}\n\nPlease check your hosting dashboard (Render, Koyeb, Railway) to ensure your service is healthy.`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #e11d48; margin-top: 0;">🚨 Site Down Alert</h2>
      <p>Hello,</p>
      <p>Your monitored site <strong>${site.name}</strong> has failed <strong>3 consecutive keep-alive pings</strong>.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Site Name:</td>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; font-weight: bold;">${site.name}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Target URL:</td>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;"><a href="${site.url}">${site.url}</a></td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Last Status:</td>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; color: #e11d48; font-weight: bold;">${site.last_status || 'Network Timeout / Connection Refused'}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Timestamp:</td>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${new Date().toUTCString()}</td>
        </tr>
      </table>
      <p style="color: #475569; font-size: 14px;">Sleepnot will continue pinging on your configured interval and will notify you as soon as the site recovers.</p>
    </div>
  `;

  return sendAlertEmail({ to: userEmail, subject, text, html });
}

/**
 * Send site recovered alert (triggered when site succeeds after being down).
 */
async function sendSiteRecoveredAlert(site, userEmail, responseMs) {
  const subject = `✅ [Sleepnot Recovered] Site Restored: ${site.name}`;
  const text = `Good news! Your site "${site.name}" (${site.url}) has recovered and responded successfully in ${responseMs}ms.\nTime: ${new Date().toUTCString()}`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #16a34a; margin-top: 0;">✅ Site Recovered</h2>
      <p>Hello,</p>
      <p>Your site <strong>${site.name}</strong> is back online and responding normally.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Site Name:</td>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; font-weight: bold;">${site.name}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Target URL:</td>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;"><a href="${site.url}">${site.url}</a></td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Response Time:</td>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; color: #16a34a; font-weight: bold;">${responseMs}ms</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Timestamp:</td>
          <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${new Date().toUTCString()}</td>
        </tr>
      </table>
    </div>
  `;

  return sendAlertEmail({ to: userEmail, subject, text, html });
}

module.exports = {
  sendAlertEmail,
  sendSiteDownAlert,
  sendSiteRecoveredAlert,
};
