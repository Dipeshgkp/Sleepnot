const app = require('./app');
const config = require('./config/env');
const { connectDb, closeDb } = require('./db/db');
const { startScheduler, stopScheduler } = require('./services/scheduler.service');

async function start() {
  try {
    await connectDb();
  } catch (err) {
    console.error('[DB] Failed to connect to MongoDB on boot:', err.message);
    if (config.NODE_ENV === 'production') {
      process.exit(1);
    }
  }

  // Start background cron jobs (ping engine, self-ping & cleanup)
  startScheduler();

  const server = app.listen(config.PORT, () => {
    console.log(`[Server] Sleepnot backend listening on port ${config.PORT} (env: ${config.NODE_ENV})`);
  });

  // Graceful shutdown
  const shutdown = async () => {
    console.log('[Server] Shutting down gracefully...');
    stopScheduler();
    await closeDb();
    server.close(() => {
      console.log('[Server] Closed remaining HTTP connections.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  return server;
}

start();

module.exports = app;
