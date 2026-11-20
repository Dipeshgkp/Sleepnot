const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const config = require('../config/env');
const { SCHEMA_SQL } = require('./schema');

let dbInstance = null;

function initDb() {
  if (dbInstance) return dbInstance;

  const dbDir = path.dirname(config.DB_PATH);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  const db = new Database(config.DB_PATH, {
    // verbose: config.NODE_ENV === 'development' ? console.log : null
  });

  // Enable WAL mode for concurrency and foreign keys for referential integrity
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // Run migrations
  db.exec(SCHEMA_SQL);

  dbInstance = db;
  return dbInstance;
}

function getDb() {
  if (!dbInstance) {
    return initDb();
  }
  return dbInstance;
}

function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = {
  initDb,
  getDb,
  closeDb,
};
