const http = require('http');
const { performance } = require('perf_hooks');
const { setupTestDb, teardownTestDb } = require('../../server/test/testHelper');
const { User, Site, Ping } = require('../../server/src/models');
const { validateUrlForSSRF } = require('../../server/src/services/ssrf.service');
const { fetchSafe } = require('../../server/src/services/fetchSafe');
const { runDailyCleanup } = require('../../server/src/services/scheduler.service');

function calcStats(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const avg = sum / sorted.length;
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const p95Idx = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1);
  return {
    runs: sorted.length,
    minMs: Number(sorted[0].toFixed(2)),
    avgMs: Number(avg.toFixed(2)),
    medianMs: Number(median.toFixed(2)),
    p95Ms: Number(sorted[p95Idx].toFixed(2)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
  };
}

async function main() {
  await setupTestDb();

  // Ensure indexes are synced
  await User.syncIndexes();
  await Site.syncIndexes();
  await Ping.syncIndexes();

  const user = await User.create({ email: `db_bench_${Date.now()}@test.edu`, passwordHash: 'hash' });
  const targetSite = await Site.create({
    userId: user._id,
    name: 'DB Bench Site',
    url: 'https://example.com',
    intervalMin: 10,
    active: true,
    verified: true,
    verifyToken: 'sleepnot_db_bench',
  });

  // 1. Telemetry Volume Query Benchmarks (1k, 5k, 10k, 25k pings)
  const volumes = [1000, 5000, 10000, 25000];
  const volumeResults = [];
  let currentInserted = 0;

  for (const targetVol of volumes) {
    const toInsert = targetVol - currentInserted;
    const batch = Array.from({ length: toInsert }, (_, i) => ({
      siteId: targetSite._id,
      statusCode: 200,
      responseMs: 40 + (i % 60),
      ok: 1,
      createdAt: new Date(Date.now() - ((currentInserted + i) % 86400) * 1000),
    }));
    await Ping.insertMany(batch);
    currentInserted = targetVol;

    // Warm-up
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await Ping.find({ siteId: targetSite._id, createdAt: { $gte: twentyFourHoursAgo } }).lean();
    await Ping.find({ siteId: targetSite._id }).sort({ createdAt: -1 }).limit(10).lean();

    const uptimeTimes = [];
    const recent10Times = [];
    for (let r = 0; r < 10; r++) {
      const t0 = performance.now();
      await Ping.find({ siteId: targetSite._id, createdAt: { $gte: twentyFourHoursAgo } }).lean();
      uptimeTimes.push(performance.now() - t0);

      const t1 = performance.now();
      await Ping.find({ siteId: targetSite._id }).sort({ createdAt: -1 }).limit(10).lean();
      recent10Times.push(performance.now() - t1);
    }

    // Compound index explain plan at this volume
    const explainRecent = await Ping.find({ siteId: targetSite._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .explain('executionStats');

    const winPlan = explainRecent.queryPlanner?.winningPlan;
    const execStats = explainRecent.executionStats;

    volumeResults.push({
      telemetryDocuments: targetVol,
      recent10Query: calcStats(recent10Times),
      uptime24hQuery: calcStats(uptimeTimes),
      explainStats: {
        stage: JSON.stringify(winPlan),
        nReturned: execStats?.nReturned,
        totalKeysExamined: execStats?.totalKeysExamined,
        totalDocsExamined: execStats?.totalDocsExamined,
        executionTimeMillis: execStats?.executionTimeMillis,
      },
    });
  }

  // 2. Site Composite Index Explain Plan ({ active: 1, verified: 1 })
  const extraSites = Array.from({ length: 200 }, (_, i) => ({
    userId: user._id,
    name: `Site ${i}`,
    url: `https://site-${i}.example.org`,
    intervalMin: 10,
    active: i % 2 === 0,
    verified: i % 3 === 0,
    verifyToken: `tok_${i}`,
  }));
  await Site.insertMany(extraSites);
  const siteExplain = await Site.find({ active: true, verified: true }).explain('executionStats');

  // 3. TTL Index Verification & Fallback Pruning Test
  const pingIndexes = await Ping.collection.indexes();
  const ttlIndex = pingIndexes.find(idx => idx.expireAfterSeconds !== undefined);

  // Insert 50 expired pings (8 days old) and verify runDailyCleanup prunes them
  const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
  await Ping.insertMany(
    Array.from({ length: 50 }, () => ({
      siteId: targetSite._id,
      statusCode: 200,
      responseMs: 50,
      ok: 1,
      createdAt: eightDaysAgo,
    }))
  );
  const countBeforeCleanup = await Ping.countDocuments({});
  const tClean0 = performance.now();
  await runDailyCleanup();
  const cleanupMs = performance.now() - tClean0;
  const countAfterCleanup = await Ping.countDocuments({});

  // 4. Unmodified SSRF Protection Benchmark (Safe isolated vectors)
  const ssrfVectors = [
    'http://127.0.0.1:5000',
    'http://localhost:3000',
    'http://[::1]:5000',
    'http://169.254.169.254/latest/meta-data/',
    'http://10.0.0.1/admin',
    'http://172.16.0.1/internal',
    'http://192.168.1.1/router',
    'http://2130706433/',
    'http://0x7f000001/',
    'http://[::ffff:127.0.0.1]/',
    'file:///etc/passwd',
    'ftp://example.com',
    'javascript:alert(1)',
    'http://user:pass@example.com',
    'http://app.internal/secret',
  ];

  let ssrfBlockedCount = 0;
  const ssrfTimes = [];
  for (const vec of ssrfVectors) {
    const t0 = performance.now();
    try {
      await validateUrlForSSRF(vec);
    } catch {
      ssrfBlockedCount++;
    }
    ssrfTimes.push(performance.now() - t0);
  }

  // 5. Unmodified fetchSafe 64KB OOM Stream Abort Benchmark
  const bombServer = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('A'.repeat(512 * 1024)); // 512 KB payload
  });
  await new Promise(resolve => bombServer.listen(0, '127.0.0.1', resolve));
  const bombPort = bombServer.address().port;
  const bombRes = await fetchSafe(`http://127.0.0.1:${bombPort}/`, {
    skipSsrfCheck: true, // internal test flag in fetchSafe.js
    maxBytes: 64 * 1024,
  });

  const output = {
    timestamp: new Date().toISOString(),
    telemetryVolumeResults: volumeResults,
    siteCompositeIndexExplain: {
      nReturned: siteExplain.executionStats?.nReturned,
      totalKeysExamined: siteExplain.executionStats?.totalKeysExamined,
      totalDocsExamined: siteExplain.executionStats?.totalDocsExamined,
      executionTimeMillis: siteExplain.executionStats?.executionTimeMillis,
      winningPlan: JSON.stringify(siteExplain.queryPlanner?.winningPlan),
    },
    ttlVerification: {
      ttlIndexPresent: Boolean(ttlIndex),
      expireAfterSeconds: ttlIndex?.expireAfterSeconds,
      expectedSeconds: 7 * 24 * 60 * 60,
      dailyCleanupPrunedCount: countBeforeCleanup - countAfterCleanup,
      cleanupExecutionMs: Number(cleanupMs.toFixed(2)),
    },
    ssrfBenchmark: {
      totalVectorsTested: ssrfVectors.length,
      blockedCount: ssrfBlockedCount,
      blockRatePct: Number(((ssrfBlockedCount / ssrfVectors.length) * 100).toFixed(2)),
      checkLatency: calcStats(ssrfTimes),
    },
    oomStreamAbort: {
      serverSentBytes: 512 * 1024,
      clientTruncated: bombRes.truncated,
      clientCapturedBytes: Buffer.byteLength(bombRes.body, 'utf8'),
      maxBytesCap: 64 * 1024,
    },
  };

  console.log(JSON.stringify(output, null, 2));

  await new Promise(resolve => bombServer.close(resolve));
  await teardownTestDb();
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
