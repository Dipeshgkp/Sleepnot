const { initDb, getDb, closeDb } = require('../src/db/db');
const { pingSite } = require('../src/services/ping.service');
const { runDailyCleanup, isWithinActiveHours, runPingCycle, domainLastPingMap } = require('../src/services/scheduler.service');

async function runPhase4And5Tests() {
  initDb();
  const db = getDb();

  console.log('[Test] --- PHASE 4 & 5 VERIFICATION ---');

  // 1. Setup test user and site
  const email = `pingtest_${Date.now()}@test.com`;
  const userResult = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)').run(email, 'hash');
  const userId = Number(userResult.lastInsertRowid);

  const siteResult = db.prepare(`
    INSERT INTO sites (user_id, name, url, interval_min, active, verified, verify_token)
    VALUES (?, ?, ?, 5, 1, 1, 'token123')
  `).run(userId, 'Public Test Site', 'https://example.com');
  const siteId = Number(siteResult.lastInsertRowid);

  // 2. Test Single Ping against a real public URL
  console.log('[Test] 1. Executing ping against https://example.com...');
  const site = db.prepare('SELECT s.*, u.email as user_email FROM sites s JOIN users u ON s.user_id = u.id WHERE s.id = ?').get(siteId);

  const pingResult = await pingSite(site);
  console.log('[Test] Ping returned:', {
    status: pingResult.statusCode,
    responseMs: pingResult.responseMs,
    ok: pingResult.ok,
  });

  if (pingResult.statusCode !== 200 || pingResult.ok !== 1) {
    throw new Error(`Expected status 200, got ${pingResult.statusCode}`);
  }

  // Check pings table
  const pingRecord = db.prepare('SELECT * FROM pings WHERE site_id = ? ORDER BY id DESC LIMIT 1').get(siteId);
  if (!pingRecord || pingRecord.status_code !== 200 || pingRecord.ok !== 1) {
    throw new Error('Ping record not properly saved in DB');
  }
  console.log('[Test] Ping record verified in database:', pingRecord);

  // Check updated site record
  const updatedSite = db.prepare('SELECT * FROM sites WHERE id = ?').get(siteId);
  if (!updatedSite.last_ping_at || updatedSite.last_status !== 200 || updatedSite.consecutive_fails !== 0) {
    throw new Error('Site status fields not updated after successful ping');
  }
  console.log('[Test] Site status successfully updated in database.');

  // 3. Test Active Hours Logic
  console.log('[Test] 2. Testing active hours checker...');
  if (!isWithinActiveHours('12:00', '09:00', '17:00')) throw new Error('12:00 should be active between 09:00 and 17:00');
  if (isWithinActiveHours('18:00', '09:00', '17:00')) throw new Error('18:00 should not be active between 09:00 and 17:00');
  // Overnight range: 22:00 to 06:00
  if (!isWithinActiveHours('23:30', '22:00', '06:00')) throw new Error('23:30 should be active for 22:00-06:00 range');
  if (!isWithinActiveHours('03:15', '22:00', '06:00')) throw new Error('03:15 should be active for 22:00-06:00 range');
  if (isWithinActiveHours('14:00', '22:00', '06:00')) throw new Error('14:00 should not be active for 22:00-06:00 range');
  console.log('[Test] Active hours logic passed.');

  // 4. Test Domain 5-minute Rate Limit
  console.log('[Test] 3. Testing 5-minute domain rate limiter...');
  domainLastPingMap.set('example.com', Date.now()); // pinged just now
  // Add a second site with the same domain
  const siteResult2 = db.prepare(`
    INSERT INTO sites (user_id, name, url, interval_min, active, verified, verify_token)
    VALUES (?, ?, ?, 5, 1, 1, 'token456')
  `).run(userId, 'Duplicate Domain Site', 'https://example.com/blog');
  const siteId2 = Number(siteResult2.lastInsertRowid);

  // Run cycle - should skip because domain was pinged less than 5 min ago
  await runPingCycle();
  const pingsForSite2 = db.prepare('SELECT COUNT(*) as count FROM pings WHERE site_id = ?').get(siteId2);
  if (pingsForSite2.count !== 0) {
    throw new Error('Domain rate limit failed: duplicate domain was pinged within 5 minutes!');
  }
  console.log('[Test] Domain 5-minute rate limit verified.');

  // 5. Test Email Alert transitions (Phase 5): 3 fails trigger alert, no dupes, recovery alert
  console.log('[Test] 4. Testing 3-consecutive-fails and recovery alert state machine...');
  const failingSiteResult = db.prepare(`
    INSERT INTO sites (user_id, name, url, interval_min, active, verified, verify_token, consecutive_fails, alert_sent)
    VALUES (?, ?, ?, 5, 1, 1, 'tok', 0, 0)
  `).run(userId, 'Failing Service', 'https://invalid-non-existent-domain-12345.org');
  const failingSiteId = Number(failingSiteResult.lastInsertRowid);

  // Ping 1 (Fail 1)
  let fSite = db.prepare('SELECT s.*, u.email as user_email FROM sites s JOIN users u ON s.user_id = u.id WHERE s.id = ?').get(failingSiteId);
  await pingSite(fSite);
  fSite = db.prepare('SELECT * FROM sites WHERE id = ?').get(failingSiteId);
  if (fSite.consecutive_fails !== 1 || fSite.alert_sent !== 0) {
    throw new Error(`Fail 1 expected: consecutive_fails=1, alert_sent=0, got: ${JSON.stringify(fSite)}`);
  }
  console.log('[Test] Fail 1: consecutive_fails = 1, alert_sent = 0');

  // Ping 2 (Fail 2)
  await pingSite(fSite);
  fSite = db.prepare('SELECT * FROM sites WHERE id = ?').get(failingSiteId);
  if (fSite.consecutive_fails !== 2 || fSite.alert_sent !== 0) {
    throw new Error(`Fail 2 expected: consecutive_fails=2, alert_sent=0, got: ${JSON.stringify(fSite)}`);
  }
  console.log('[Test] Fail 2: consecutive_fails = 2, alert_sent = 0');

  // Ping 3 (Fail 3 -> triggers Down Alert and sets alert_sent = 1)
  await pingSite(fSite);
  fSite = db.prepare('SELECT * FROM sites WHERE id = ?').get(failingSiteId);
  if (fSite.consecutive_fails !== 3 || fSite.alert_sent !== 1) {
    throw new Error(`Fail 3 expected: consecutive_fails=3, alert_sent=1, got: ${JSON.stringify(fSite)}`);
  }
  console.log('[Test] Fail 3: Alert triggered! alert_sent = 1');

  // Ping 4 (Fail 4 -> must NOT trigger duplicate alert)
  await pingSite(fSite);
  fSite = db.prepare('SELECT * FROM sites WHERE id = ?').get(failingSiteId);
  if (fSite.consecutive_fails !== 4 || fSite.alert_sent !== 1) {
    throw new Error(`Fail 4 expected: consecutive_fails=4, alert_sent=1, got: ${JSON.stringify(fSite)}`);
  }
  console.log('[Test] Fail 4: No duplicate alert sent (alert_sent remains 1)');

  // Now simulate recovery: change URL to example.com and ping
  db.prepare('UPDATE sites SET url = ? WHERE id = ?').run('https://example.com', failingSiteId);
  fSite = db.prepare('SELECT s.*, u.email as user_email FROM sites s JOIN users u ON s.user_id = u.id WHERE s.id = ?').get(failingSiteId);
  await pingSite(fSite);
  fSite = db.prepare('SELECT * FROM sites WHERE id = ?').get(failingSiteId);
  if (fSite.consecutive_fails !== 0 || fSite.alert_sent !== 0) {
    throw new Error(`Recovery expected: consecutive_fails=0, alert_sent=0, got: ${JSON.stringify(fSite)}`);
  }
  console.log('[Test] Recovery: Recovery alert dispatched, consecutive_fails reset to 0, alert_sent reset to 0.');

  // 6. Test Daily Cleanup of pings older than 7 days
  console.log('[Test] 5. Testing daily cleanup job (> 7 days retention)...');
  // Insert an old ping from 8 days ago
  db.prepare(`
    INSERT INTO pings (site_id, status_code, response_ms, ok, created_at)
    VALUES (?, 200, 150, 1, datetime('now', '-8 days'))
  `).run(siteId);

  // Insert a recent ping from 1 day ago
  db.prepare(`
    INSERT INTO pings (site_id, status_code, response_ms, ok, created_at)
    VALUES (?, 200, 150, 1, datetime('now', '-1 day'))
  `).run(siteId);

  runDailyCleanup();

  const oldPings = db.prepare(`
    SELECT COUNT(*) as count FROM pings WHERE created_at < datetime('now', '-7 days')
  `).get();
  if (oldPings.count !== 0) {
    throw new Error(`Expected 0 old pings after cleanup, found ${oldPings.count}`);
  }
  console.log('[Test] Daily cleanup successfully pruned pings older than 7 days.');

  console.log('\n[Test] >>> PHASE 4 & 5 TESTS ALL PASSED <<<');
  closeDb();
}

runPhase4And5Tests().catch(err => {
  console.error('[Test] FAIL:', err);
  process.exit(1);
});
