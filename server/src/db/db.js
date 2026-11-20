const mongoose = require('mongoose');
const config = require('../config/env');

let isConnected = false;

async function connectDb(customUri = null) {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri = customUri || config.MONGODB_URI;

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    isConnected = true;
    console.log(`[DB] Connected to MongoDB successfully (${conn.connection.host || 'Atlas/cluster'})`);
    return conn;
  } catch (err) {
    console.error(`[DB] Fatal error connecting to MongoDB (${uri}):`, err.message);
    throw err;
  }
}

async function closeDb() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
    console.log('[DB] Disconnected from MongoDB.');
  }
}

mongoose.connection.on('disconnected', () => {
  isConnected = false;
  console.log('[DB] MongoDB disconnected.');
});

mongoose.connection.on('error', (err) => {
  console.error('[DB] MongoDB connection error:', err.message);
});

module.exports = {
  connectDb,
  closeDb,
  mongoose,
};
