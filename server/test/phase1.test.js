const { initDb, getDb, closeDb } = require('../src/db/db');

function runTest() {
  console.log('[Test] Initializing DB...');
  initDb();
  const db = getDb();

  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('users', 'sites', 'pings')").all();
  console.log('[Test] Tables found in DB:', tables.map(t => t.name));

  const tableNames = tables.map(t => t.name);
  if (!tableNames.includes('users') || !tableNames.includes('sites') || !tableNames.includes('pings')) {
    console.error('[Test] FAIL: Missing one or more required tables.');
    process.exit(1);
  }

  // Check columns for users
  const userCols = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
  console.log('[Test] users columns:', userCols);
  ['id', 'email', 'password_hash', 'created_at'].forEach(col => {
    if (!userCols.includes(col)) throw new Error(`Missing column ${col} in users`);
  });

  // Check columns for sites
  const siteCols = db.prepare("PRAGMA table_info(sites)").all().map(c => c.name);
  console.log('[Test] sites columns:', siteCols);
  ['id', 'user_id', 'name', 'url', 'interval_min', 'active', 'verified', 'verify_token', 'consecutive_fails'].forEach(col => {
    if (!siteCols.includes(col)) throw new Error(`Missing column ${col} in sites`);
  });

  // Check columns for pings
  const pingCols = db.prepare("PRAGMA table_info(pings)").all().map(c => c.name);
  console.log('[Test] pings columns:', pingCols);
  ['id', 'site_id', 'status_code', 'response_ms', 'ok', 'created_at'].forEach(col => {
    if (!pingCols.includes(col)) throw new Error(`Missing column ${col} in pings`);
  });

  console.log('[Test] SUCCESS: All tables and columns verified successfully.');
  closeDb();
}

runTest();
