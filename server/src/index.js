const app = require('./app');
const config = require('./config/env');
const { initDb } = require('./db/db');
const { startScheduler, stopScheduler } = require('./services/scheduler.service');

// Initialize database
try {
  initDb();
  console.log(`[DB] Database initialized successfully at ${config.DB_PATH}`);
} catch (err) {
  console.error('[DB] Fatal error initializing database:', err);
  process.exit(1);
}

// Start background cron jobs (ping engine & daily cleanup)
startScheduler();

const server = app.listen(config.PORT, () => {
  console.log(`[Server] Sleepnot backend listening on port ${config.PORT} (env: ${config.NODE_ENV})`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received, shutting down gracefully...');
  stopScheduler();
  server.close(() => {
    console.log('[Server] Closed remaining connections.');
    process.exit(0);
  });
});

module.exports = server;
