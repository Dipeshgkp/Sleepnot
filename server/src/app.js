const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const path = require('path');
const config = require('./config/env');
const { errorHandler } = require('./middleware/errorHandler');
const { csrfOriginProtection } = require('./middleware/csrf');

const app = express();

// Trust reverse proxy (e.g. Render, Nginx) so client IP is accurately obtained for rate limiting
app.set('trust proxy', 1);

// Security headers with Helmet
app.use(helmet({
  contentSecurityPolicy: false, // Allows flexible UI rendering and charting
  crossOriginEmbedderPolicy: false,
}));

// Cross-Origin Resource Sharing (CORS) with strict origin whitelisting
const normalizeOrigin = (url) => (url ? url.trim().replace(/\/+$/, '') : null);

const allowedOrigins = [
  normalizeOrigin(config.APP_URL),
  normalizeOrigin(process.env.CLIENT_URL),
  normalizeOrigin(process.env.FRONTEND_URL),
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5000',
  'http://127.0.0.1:5000',
  'http://localhost:3000',
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    // Allow non-browser requests (e.g. mobile apps, curl, internal server calls)
    if (!origin) return callback(null, true);

    const isExplicitlyAllowed = allowedOrigins.includes(origin);
    const isDevLocalhost = config.NODE_ENV === 'development' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

    if (isExplicitlyAllowed || isDevLocalhost) {
      return callback(null, true);
    }
    return callback(new Error(`CORS error: Origin "${origin}" is not permitted by Sleepnot security policy.`));
  },
  credentials: true,
}));

// Body parsing with safe size caps
app.use(express.json({ limit: '64kb' }));
app.use(express.urlencoded({ extended: true, limit: '64kb' }));
app.use(cookieParser());
app.use(csrfOriginProtection);

// Public health check endpoint (exempt from auth and strict rate limits)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

const authRoutes = require('./routes/auth.routes');
const sitesRoutes = require('./routes/sites.routes');
const contactRoutes = require('./routes/contact.routes');

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/sites', sitesRoutes);
app.use('/api', contactRoutes);

// Serve client production build if available
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (require('fs').existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(clientDistPath, 'index.html'));
    }
    next();
  });
}

// Central error handler
app.use(errorHandler);

module.exports = app;
