const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const targetAppUrl = process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || '';

const config = {
  PORT: parseInt(process.env.PORT, 10) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  APP_URL: targetAppUrl || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173'),
  RENDER_EXTERNAL_URL: process.env.RENDER_EXTERNAL_URL || '',
  SELF_PING_URL: targetAppUrl || '',
  JWT_SECRET: process.env.JWT_SECRET || 'dev_super_secret_jwt_key_1234567890',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/sleepnot',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: parseInt(process.env.SMTP_PORT, 10) || 587,
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || 'Sleepnot Alerts <no-reply@sleepnot.app>',
  CONTACT_INBOX: process.env.CONTACT_INBOX || '',
};

// Security Check: Verify JWT Secret strength in production
if (config.NODE_ENV === 'production') {
  if (
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32 ||
    process.env.JWT_SECRET.includes('dev_super_secret') ||
    process.env.JWT_SECRET.includes('replace')
  ) {
    throw new Error(
      '[FATAL SECURITY ERROR] A strong, cryptographically secure JWT_SECRET of at least 32 characters is required in production! Server startup aborted.'
    );
  }
}

module.exports = config;
