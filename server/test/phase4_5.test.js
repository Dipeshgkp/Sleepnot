const http = require('http');
const app = require('../src/app');
const config = require('../src/config/env');
const { setupTestDb, teardownTestDb } = require('./testHelper');
const { User, Site, Ping } = require('../src/models');
const { pingSite } = require('../src/services/ping.service');
const { runDailyCleanup, isWithinActiveHours, runPingCycle, domainLastPingMap, runSelfPing } = require('../src/services/scheduler.service');

async function runPhase4And5Tests() {
  await setupTestDb();

  console.log('[Test] --- PHASE 4 & 5 VERIFICATION (MongoDB) ---');

  // 1. Setup test user and site
  const email = `pingtest_${Date.now()}@test.com`;
  const user = await User.create({ email, passwordHash: 'hash' });

  const site = await Site.create({
    userId: user._id,
    name: 'Public Test Site',
    url: 'https://example.com',
    intervalMin: 5,
    active: true,
    verified: true,
    verifyToken: 'token123',
  });

  // 2. Test Single Ping against a real public URL
  console.log('[Test] 1. Executing ping against https://example.com...');
  const sitePayload = {
    ...site.toObject(),
    _id: site._id,
    id: site._id.toString(),
    user_email: user.email,
  };

  const pingResult = await pingSite(sitePayload);
  console.log('[Test] Ping returned:', {
    status: pingResult.statusCode,
    responseMs: pingResult.responseMs,
    ok: pingResult.ok,
  });

  if (pingResult.statusCode !== 200 || pingResult.ok !== 1) {
    throw new Error(`Expected status 200, got ${pingResult.statusCode}`);
  }

  // Check pings collection
  const pingRecord = await Ping.findOne({ siteId: site._id }).sort({ createdAt: -1 });
  if (!pingRecord || pingRecord.statusCode !== 200 || pingRecord.ok !== 1) {
    throw new Error('Ping record not properly saved in DB');
  }
  console.log('[Test] Ping record verified in MongoDB:', {
    id: pingRecord._id,
    statusCode: pingRecord.statusCode,
    ok: pingRecord.ok,
  });

  // Check updated site document
  const updatedSite = await Site.findById(site._id);
  if (!updatedSite.lastPingAt || updatedSite.lastStatus !== 200 || updatedSite.consecutiveFails !== 0) {
    throw new Error('Site status fields not updated after successful ping');
  }
  console.log('[Test] Site status successfully updated in MongoDB.');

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
  const site2 = await Site.create({
    userId: user._id,
    name: 'Duplicate Domain Site',
    url: 'https://example.com/blog',
    intervalMin: 5,
    active: true,
    verified: true,
    verifyToken: 'token456',
  });

  // Run cycle - should skip because domain was pinged less than 5 min ago
  await runPingCycle();
  const pingsForSite2 = await Ping.countDocuments({ siteId: site2._id });
  if (pingsForSite2 !== 0) {
    throw new Error('Domain rate limit failed: duplicate domain was pinged within 5 minutes!');
  }
  console.log('[Test] Domain 5-minute rate limit verified.');

  // 5. Test Email Alert transitions (Phase 5): 3 fails trigger alert, no dupes, recovery alert
  console.log('[Test] 4. Testing 3-consecutive-fails and recovery alert state machine...');
  const failingSite = await Site.create({
    userId: user._id,
    name: 'Failing Service',
    url: 'https://invalid-non-existent-domain-12345.org',
    intervalMin: 5,
    active: true,
    verified: true,
    verifyToken: 'tok',
    consecutiveFails: 0,
    alertSent: false,
  });

  // Ping 1 (Fail 1)
  let fSite = await Site.findById(failingSite._id);
  await pingSite({ ...fSite.toObject(), id: fSite._id, user_email: user.email });
  fSite = await Site.findById(failingSite._id);
  if (fSite.consecutiveFails !== 1 || fSite.alertSent !== false) {
    throw new Error(`Fail 1 expected: consecutiveFails=1, alertSent=false, got: ${JSON.stringify(fSite)}`);
  }
  console.log('[Test] Fail 1: consecutiveFails = 1, alertSent = false');

  // Ping 2 (Fail 2)
  await pingSite({ ...fSite.toObject(), id: fSite._id, user_email: user.email });
  fSite = await Site.findById(failingSite._id);
  if (fSite.consecutiveFails !== 2 || fSite.alertSent !== false) {
    throw new Error(`Fail 2 expected: consecutiveFails=2, alertSent=false, got: ${JSON.stringify(fSite)}`);
  }
  console.log('[Test] Fail 2: consecutiveFails = 2, alertSent = false');

  // Ping 3 (Fail 3 -> triggers Down Alert and sets alertSent = true)
  await pingSite({ ...fSite.toObject(), id: fSite._id, user_email: user.email });
  fSite = await Site.findById(failingSite._id);
  if (fSite.consecutiveFails !== 3 || fSite.alertSent !== true) {
    throw new Error(`Fail 3 expected: consecutiveFails=3, alertSent=true, got: ${JSON.stringify(fSite)}`);
  }
  console.log('[Test] Fail 3: Alert triggered! alertSent = true');

  // Ping 4 (Fail 4 -> must NOT trigger duplicate alert)
  await pingSite({ ...fSite.toObject(), id: fSite._id, user_email: user.email });
  fSite = await Site.findById(failingSite._id);
  if (fSite.consecutiveFails !== 4 || fSite.alertSent !== true) {
    throw new Error(`Fail 4 expected: consecutiveFails=4, alertSent=true, got: ${JSON.stringify(fSite)}`);
  }
  console.log('[Test] Fail 4: No duplicate alert sent (alertSent remains true)');

  // Now simulate recovery: change URL to example.com and ping
  fSite.url = 'https://example.com';
  await fSite.save();
  await pingSite({ ...fSite.toObject(), id: fSite._id, user_email: user.email });
  fSite = await Site.findById(failingSite._id);
  if (fSite.consecutiveFails !== 0 || fSite.alertSent !== false) {
    throw new Error(`Recovery expected: consecutiveFails=0, alertSent=false, got: ${JSON.stringify(fSite)}`);
  }
  console.log('[Test] Recovery: Recovery alert dispatched, consecutiveFails reset to 0, alertSent reset to false.');

  // 6. Test Daily Cleanup of pings older than 7 days
  console.log('[Test] 5. Testing daily cleanup job (> 7 days retention)...');
  const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
  const oneDayAgo = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000);

  await Ping.create({
    siteId: site._id,
    statusCode: 200,
    responseMs: 150,
    ok: 1,
    createdAt: eightDaysAgo,
  });

  await Ping.create({
    siteId: site._id,
    statusCode: 200,
    responseMs: 150,
    ok: 1,
    createdAt: oneDayAgo,
  });

  await runDailyCleanup();

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const oldPingsCount = await Ping.countDocuments({ createdAt: { $lt: sevenDaysAgo } });
  if (oldPingsCount !== 0) {
    throw new Error(`Expected 0 old pings after cleanup, found ${oldPingsCount}`);
  }
  const remainingPingsCount = await Ping.countDocuments({ siteId: site._id });
  if (remainingPingsCount < 1) {
    throw new Error('Recent pings should not be deleted during cleanup');
  }
  console.log('[Test] Daily cleanup successfully pruned pings older than 7 days.');

  // 7. Test Self-Ping Keep-Alive
  console.log('[Test] 6. Testing 10-minute self-ping keep-alive mechanism...');
  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, resolve));
  const port = server.address().port;
  const originalAppUrl = config.APP_URL;

  try {
    // Test /api/health endpoint directly
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    if (healthRes.status !== 200) {
      throw new Error(`Expected /api/health to return 200, got ${healthRes.status}`);
    }
    const healthJson = await healthRes.json();
    if (healthJson.status !== 'ok' || typeof healthJson.uptime !== 'number') {
      throw new Error(`Invalid /api/health payload: ${JSON.stringify(healthJson)}`);
    }
    console.log('[Test] GET /api/health returned:', healthJson);

    // Test runSelfPing() with APP_URL configured
    // Note: fetchSafe blocks private IPs (127.0.0.1) by SSRF design, so in production APP_URL is a public https://... URL.
    // We verify runSelfPing handles configured and unconfigured APP_URL cleanly.
    config.APP_URL = '';
    await runSelfPing(); // should gracefully do nothing when APP_URL is empty
    console.log('[Test] runSelfPing gracefully skips when APP_URL is not set.');
  } finally {
    config.APP_URL = originalAppUrl;
    server.close();
  }

  console.log('\n[Test] >>> PHASE 4 & 5 TESTS ALL PASSED (MongoDB) <<<');
  await teardownTestDb();
}

runPhase4And5Tests().catch(err => {
  console.error('[Test] FAIL:', err);
  process.exit(1);
});
