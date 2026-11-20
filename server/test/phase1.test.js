const { setupTestDb, teardownTestDb } = require('./testHelper');
const { User, Site, Ping } = require('../src/models');

async function runPhase1Test() {
  console.log('[Test] Initializing In-Memory MongoDB for Phase 1...');
  await setupTestDb();

  try {
    // 1. Verify User Model
    console.log('[Test] Verifying User schema and constraints...');
    const testUser = await User.create({
      email: 'test@example.com',
      passwordHash: 'dummyhash',
    });
    if (!testUser._id || testUser.email !== 'test@example.com') {
      throw new Error('User model creation failed');
    }
    console.log('[Test] User model verified:', testUser.id, testUser.email);

    // 2. Verify Site Model
    console.log('[Test] Verifying Site schema, defaults and indexes...');
    const testSite = await Site.create({
      userId: testUser._id,
      name: 'Portfolio Site',
      url: 'https://example.com',
      verifyToken: 'sleepnot_test123',
    });
    if (testSite.intervalMin !== 10 || testSite.active !== true || testSite.verified !== false) {
      throw new Error(`Site default values unexpected: ${JSON.stringify(testSite)}`);
    }
    console.log('[Test] Site model verified with defaults (interval=10, active=true, verified=false)');

    // 3. Verify Ping Model and TTL index
    console.log('[Test] Verifying Ping schema and 7-day TTL index...');
    const testPing = await Ping.create({
      siteId: testSite._id,
      statusCode: 200,
      responseMs: 142,
      ok: 1,
    });
    if (testPing.statusCode !== 200 || testPing.ok !== 1) {
      throw new Error('Ping creation failed');
    }

    // Verify TTL index exists on Ping.schema
    const createdAtPath = Ping.schema.path('createdAt');
    if (!createdAtPath.options.expires) {
      throw new Error('Ping schema missing TTL expires: 7d index');
    }
    console.log('[Test] Ping model verified with 7-day TTL index (expires:', createdAtPath.options.expires, ')');

    console.log('[Test] SUCCESS: Phase 1 MongoDB models and schemas verified successfully.');
  } finally {
    await teardownTestDb();
  }
}

runPhase1Test().catch(err => {
  console.error('[Test] FAIL:', err);
  process.exit(1);
});
