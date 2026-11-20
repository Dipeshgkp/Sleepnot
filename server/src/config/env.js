const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const config = {
  PORT: parseInt(process.env.PORT, 10) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  APP_URL: process.env.APP_URL || 'http://localhost:5173',
  JWT_SECRET: process.env.JWT_SECRET || 'dev_super_secret_jwt_key_1234567890',
  DB_PATH: process.env.DB_PATH || path.resolve(__dirname, '../../data/sleepnot.sqlite'),
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: parseInt(process.env.SMTP_PORT, 10) || 587,
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || 'Sleepnot Alerts <no-reply@sleepnot.app>',
};

module.exports = config;
