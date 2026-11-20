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
  const appBaseUrl = config.APP_URL ? config.APP_URL.replace(/\/+$/, '') : 'https://sleepnot.app';
  const settingsUrl = `${appBaseUrl}/settings`;
  const subject = `🚨 [Sleepnot Alert] Site Down: ${site.name}`;
  const text = `Alert: Your site "${site.name}" (${site.url}) has failed 3 consecutive keep-alive pings.\nLast Status Code: ${site.last_status || 'Connection Error/Timeout'}\nTime: ${new Date().toUTCString()}\n\nPlease check your hosting dashboard (Render, Koyeb, Railway) to ensure your service is healthy.\n\n---\nYou received this because you added "${site.name}" to Sleepnot.\nManage alert preferences in Settings: ${settingsUrl}`;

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
      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; line-height: 1.5;">
        You received this because you added <strong>${site.name}</strong> to Sleepnot.<br />
        <a href="${settingsUrl}" style="color: #10b981; text-decoration: underline;">Manage your alert preferences in Settings</a>
      </div>
    </div>
  `;

  return sendAlertEmail({ to: userEmail, subject, text, html });
}

/**
 * Send site recovered alert (triggered when site succeeds after being down).
 */
async function sendSiteRecoveredAlert(site, userEmail, responseMs) {
  const appBaseUrl = config.APP_URL ? config.APP_URL.replace(/\/+$/, '') : 'https://sleepnot.app';
  const settingsUrl = `${appBaseUrl}/settings`;
  const subject = `✅ [Sleepnot Recovered] Site Restored: ${site.name}`;
  const text = `Good news! Your site "${site.name}" (${site.url}) has recovered and responded successfully in ${responseMs}ms.\nTime: ${new Date().toUTCString()}\n\n---\nYou received this because you added "${site.name}" to Sleepnot.\nManage alert preferences in Settings: ${settingsUrl}`;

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
      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; line-height: 1.5;">
        You received this because you added <strong>${site.name}</strong> to Sleepnot.<br />
        <a href="${settingsUrl}" style="color: #10b981; text-decoration: underline;">Manage your alert preferences in Settings</a>
      </div>
    </div>
  `;

  return sendAlertEmail({ to: userEmail, subject, text, html });
}

/**
 * Send password reset email with secure 1-hour single-use token link.
 */
async function sendPasswordResetEmail(userEmail, resetToken, clientUrl) {
  const baseUrl = clientUrl || config.APP_URL || 'http://localhost:5173';
  const resetUrl = `${baseUrl.replace(/\/$/, '')}/reset-password?token=${resetToken}`;
  const subject = '🔒 [Sleepnot] Reset Your Password';
  const text = `Hello,\n\nYou recently requested to reset your password for your Sleepnot account.\nClick the link below to set a new password:\n\n${resetUrl}\n\nThis link will expire in 1 hour. If you did not make this request, you can safely ignore this email — your account remains completely secure.\n\nBest regards,\nThe Sleepnot Team`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 580px; margin: 0 auto; padding: 32px 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff; color: #1e293b;">
      <div style="margin-bottom: 24px; text-align: center;">
        <h2 style="color: #0f172a; margin: 0; font-size: 24px; letter-spacing: -0.5px;">Sleep<span style="color: #10b981;">not</span></h2>
      </div>
      <h3 style="color: #0f172a; margin-top: 0; font-size: 18px;">Password Reset Request</h3>
      <p style="color: #475569; font-size: 15px; line-height: 1.6;">
        We received a request to reset the password for your Sleepnot account (<strong>${userEmail}</strong>).
      </p>
      <div style="margin: 28px 0; text-align: center;">
        <a href="${resetUrl}" style="display: inline-block; background-color: #10b981; color: #ffffff; padding: 12px 28px; border-radius: 8px; font-weight: 600; text-decoration: none; font-size: 15px; box-shadow: 0 2px 4px rgba(16, 185, 129, 0.2);">
          Reset Password
        </a>
      </div>
      <p style="color: #64748b; font-size: 13px; line-height: 1.5;">
        Or copy and paste this URL into your browser:<br />
        <a href="${resetUrl}" style="color: #10b981; word-break: break-all;">${resetUrl}</a>
      </p>
      <div style="margin-top: 28px; padding-top: 20px; border-top: 1px solid #f1f5f9; color: #94a3b8; font-size: 12px; line-height: 1.5;">
        <p style="margin: 0;">⏱️ This single-use link is valid for <strong>1 hour</strong>. For security, all active login sessions will be invalidated after resetting your password.</p>
        <p style="margin: 8px 0 0 0;">If you didn't request a password reset, you can safely ignore this email. No changes will be made to your account.</p>
      </div>
    </div>
  `;

  return sendAlertEmail({ to: userEmail, subject, text, html });
}

/**
 * Send contact inquiry notification to internal CONTACT_INBOX.
 * Reply-To is set to visitor's email. Never crashes if email dispatch fails.
 */
async function sendContactNotification({ name, email, subject, message }) {
  if (!config.CONTACT_INBOX) {
    console.log(`[Contact Form] (No CONTACT_INBOX configured) Message from ${name} <${email}>: [${subject}] ${message}`);
    return { mock: true, sent: true };
  }

  const mailer = getTransporter();
  const mailSubject = `📩 [Sleepnot Contact] ${subject}: from ${name}`;
  const text = `New contact form submission:\n\nFrom: ${name} <${email}>\nTopic: ${subject}\nTime: ${new Date().toUTCString()}\n\nMessage:\n${message}\n`;
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h3 style="color: #0f172a; margin-top: 0;">New Contact Form Message</h3>
      <p><strong>From:</strong> ${name} &lt;${email}&gt;</p>
      <p><strong>Topic:</strong> ${subject}</p>
      <p><strong>Date:</strong> ${new Date().toUTCString()}</p>
      <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
      <div style="background-color: #f8fafc; padding: 16px; border-radius: 6px; white-space: pre-wrap; font-family: monospace; font-size: 13px;">${message}</div>
    </div>
  `;

  if (!mailer) {
    console.log(`[Contact Form Mock] Dispatched to internal inbox. Reply-To: ${email}`);
    return { mock: true, sent: true };
  }

  try {
    const info = await mailer.sendMail({
      from: config.SMTP_FROM,
      to: config.CONTACT_INBOX,
      replyTo: email,
      subject: mailSubject,
      text,
      html,
    });
    return { mock: false, sent: true, messageId: info.messageId };
  } catch (err) {
    console.error('[Contact Form] Failed to dispatch contact notification email:', err.message);
    return { error: err.message, sent: false };
  }
}

module.exports = {
  sendAlertEmail,
  sendSiteDownAlert,
  sendSiteRecoveredAlert,
  sendPasswordResetEmail,
  sendContactNotification,
};
