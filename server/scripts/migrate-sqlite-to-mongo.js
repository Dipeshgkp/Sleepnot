#!/usr/bin/env node

/**
 * migrate-sqlite-to-mongo.js
 *
 * Migrates existing data from SQLite (`data/sleepnot.sqlite` or `data/wakeup.sqlite`)
 * into MongoDB Atlas, preserving all User accounts, Site configurations, and Ping history
 * while mapping auto-increment integer IDs to MongoDB ObjectIds.
 *
 * Usage:
 *   node server/scripts/migrate-sqlite-to-mongo.js [path/to/sqlite.db]
 */

const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const mongoose = require('mongoose');
const config = require('../src/config/env');
const { User, Site, Ping } = require('../src/models');

async function main() {
  console.log('\n======================================================');
  console.log('   SLEEPNOT SQLITE -> MONGODB ATLAS DATA MIGRATION');
  console.log('======================================================\n');

  const defaultDbPath = path.resolve(__dirname, '../../data/sleepnot.sqlite');
  const fallbackDbPath = path.resolve(__dirname, '../../data/wakeup.sqlite');
  const dbPath = process.argv[2] || (fs.existsSync(defaultDbPath) ? defaultDbPath : fallbackDbPath);

  if (!fs.existsSync(dbPath)) {
    console.error(`[Error] SQLite database not found at "${dbPath}".`);
    console.log('Please provide the path to your SQLite database file:');
    console.log('  node server/scripts/migrate-sqlite-to-mongo.js ./data/sleepnot.sqlite\n');
    process.exit(1);
  }

  console.log(`[Migration] Source SQLite database: ${dbPath}`);
  console.log(`[Migration] Target MongoDB: ${config.MONGODB_URI.replace(/:([^:@]{3,})@/, ':****@')}`);

  // Extract SQLite tables as JSON via Python built-in sqlite3 module
  const pythonScript = `
import sqlite3, json, sys

con = sqlite3.connect(sys.argv[1])
con.row_factory = sqlite3.Row

def query_table(name):
    cur = con.cursor()
    try:
        rows = cur.execute(f"SELECT * FROM {name}").fetchall()
        return [dict(r) for r in rows]
    except Exception as e:
        return []

data = {
    'users': query_table('users'),
    'sites': query_table('sites'),
    'pings': query_table('pings')
}
print(json.dumps(data))
`;

  console.log('[Migration] Reading SQLite database tables...');
  const pyResult = spawnSync('python', ['-c', pythonScript, dbPath], {
    encoding: 'utf-8',
    maxBuffer: 50 * 1024 * 1024,
  });

  if (pyResult.error || pyResult.status !== 0) {
    console.error('[Error] Failed to extract data from SQLite:', pyResult.stderr || pyResult.error);
    process.exit(1);
  }

  const sqliteData = JSON.parse(pyResult.stdout);
  console.log(
    `[Migration] Extracted ${sqliteData.users.length} users, ${sqliteData.sites.length} sites, ${sqliteData.pings.length} ping logs.`
  );

  // Connect to MongoDB
  console.log('[Migration] Connecting to MongoDB...');
  await mongoose.connect(config.MONGODB_URI);
  console.log('[Migration] Connected successfully.\n');

  const userIdMap = new Map(); // sqlite_user_id -> mongo_user_id
  const siteIdMap = new Map(); // sqlite_site_id -> mongo_site_id

  // 1. Migrate Users
  console.log('[Migration] 1/3 Migrating Users...');
  let migratedUsers = 0;
  for (const u of sqliteData.users) {
    const existing = await User.findOne({ email: u.email.toLowerCase().trim() });
    if (existing) {
      userIdMap.set(u.id, existing._id);
      console.log(`  - User ${u.email} already exists in MongoDB, mapped ID.`);
    } else {
      const created = await User.create({
        email: u.email.toLowerCase().trim(),
        passwordHash: u.password_hash || u.passwordHash,
        createdAt: u.created_at ? new Date(u.created_at) : new Date(),
      });
      userIdMap.set(u.id, created._id);
      migratedUsers++;
      console.log(`  + Migrated user: ${u.email} -> ${created._id}`);
    }
  }

  // 2. Migrate Sites
  console.log(`\n[Migration] 2/3 Migrating Sites...`);
  let migratedSites = 0;
  for (const s of sqliteData.sites) {
    const mongoUserId = userIdMap.get(s.user_id);
    if (!mongoUserId) {
      console.warn(`  ! Skipping site "${s.name}" (SQLite user_id ${s.user_id} not found).`);
      continue;
    }

    const existingSite = await Site.findOne({ userId: mongoUserId, url: s.url });
    if (existingSite) {
      siteIdMap.set(s.id, existingSite._id);
      console.log(`  - Site "${s.name}" already exists in MongoDB, mapped ID.`);
    } else {
      const createdSite = await Site.create({
        userId: mongoUserId,
        name: s.name,
        url: s.url,
        intervalMin: s.interval_min || 10,
        active: s.active === 1 || s.active === true,
        verified: s.verified === 1 || s.verified === true,
        verifyToken: s.verify_token,
        activeFrom: s.active_from || null,
        activeTo: s.active_to || null,
        lastPingAt: s.last_ping_at ? new Date(s.last_ping_at) : null,
        lastStatus: s.last_status || null,
        consecutiveFails: s.consecutive_fails || 0,
        alertSent: s.alert_sent === 1 || s.alert_sent === true,
        createdAt: s.created_at ? new Date(s.created_at) : new Date(),
      });
      siteIdMap.set(s.id, createdSite._id);
      migratedSites++;
      console.log(`  + Migrated site: "${s.name}" (${s.url})`);
    }
  }

  // 3. Migrate Pings (recent history)
  console.log(`\n[Migration] 3/3 Migrating Pings...`);
  let migratedPings = 0;
  const pingsToInsert = [];
  for (const p of sqliteData.pings) {
    const mongoSiteId = siteIdMap.get(p.site_id);
    if (!mongoSiteId) continue;

    pingsToInsert.push({
      siteId: mongoSiteId,
      statusCode: p.status_code,
      responseMs: p.response_ms,
      ok: p.ok === 1 || p.ok === true ? 1 : 0,
      createdAt: p.created_at ? new Date(p.created_at) : new Date(),
    });
  }

  if (pingsToInsert.length > 0) {
    await Ping.insertMany(pingsToInsert, { ordered: false });
    migratedPings = pingsToInsert.length;
  }
  console.log(`  + Migrated ${migratedPings} ping history entries.`);

  console.log('\n======================================================');
  console.log('   MIGRATION COMPLETED SUCCESSFULLY!');
  console.log(`   Users: ${migratedUsers} migrated (${sqliteData.users.length} total)`);
  console.log(`   Sites: ${migratedSites} migrated (${sqliteData.sites.length} total)`);
  console.log(`   Pings: ${migratedPings} migrated (${sqliteData.pings.length} total)`);
  console.log('======================================================\n');

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('[Fatal Migration Error]:', err);
  process.exit(1);
});
