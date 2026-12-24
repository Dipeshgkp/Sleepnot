const http = require('http');
const dns = require('dns');
const { performance } = require('perf_hooks');

// Intercept dns.lookup in-process so *.bench.local resolves to 127.0.0.1
const origDnsLookup = dns.lookup;
dns.lookup = function (hostname, opts, cb) {
  if (typeof opts === 'function') {
    cb = opts;
    opts = {};
  }
  if (typeof hostname === 'string' && hostname.endsWith('.bench.local')) {
    if (opts && opts.all) {
      return process.nextTick(() => cb(null, [{ address: '127.0.0.1', family: 4 }]));
    }
    return process.nextTick(() => cb(null, '127.0.0.1', 4));
  }
  return origDnsLookup.call(dns, hostname, opts, cb);
};

// Patch ssrf.service in-process to allow *.bench.local & 127.0.0.1 for local mock HTTP benchmarking
const ssrfPath = require.resolve('../../server/src/services/ssrf.service');
const realSsrf = require(ssrfPath);
require.cache[ssrfPath].exports = {
  ...realSsrf,
  isPrivateIP: (ip) => {
    if (ip === '127.0.0.1' || ip === '::1') return false;
    return realSsrf.isPrivateIP(ip);
  },
  validateUrlForSSRF: async (rawUrl) => {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.endsWith('.bench.local') || parsed.hostname === '127.0.0.1') {
      return { valid: true, hostname: parsed.hostname, resolvedIps: ['127.0.0.1'] };
    }
    return realSsrf.validateUrlForSSRF(rawUrl);
  },
};

const { setupTestDb, teardownTestDb } = require('../../server/test/testHelper');
const { User, Site, Ping } = require('../../server/src/models');
const { runPingCycle, domainLastPingMap } = require('../../server/src/services/scheduler.service');
const { pingSite } = require('../../server/src/services/ping.service');

function calcStats(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const avg = sum / sorted.length;
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const p95Idx = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1);
  const variance = sorted.reduce((acc, v) => acc + Math.pow(v - avg, 2), 0) / sorted.length;
  return {
    runs: sorted.length,
    minMs: Number(sorted[0].toFixed(2)),
    avgMs: Number(avg.toFixed(2)),
    medianMs: Number(median.toFixed(2)),
    p95Ms: Number(p95Idx >= 0 ? sorted[p95Idx].toFixed(2) : 0),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
    stdDevMs: Number(Math.sqrt(variance).toFixed(2)),
  };
}

async function main() {
  await setupTestDb();

  // Track active simultaneous connections to verify p-limit(20)
  let currentConcurrent = 0;
  let peakConcurrent = 0;
  let totalMockRequests = 0;
  let simulatedFailMode = false;

  const mockServer = http.createServer((req, res) => {
    currentConcurrent++;
    totalMockRequests++;
    if (currentConcurrent > peakConcurrent) {
      peakConcurrent = currentConcurrent;
    }

    // 10ms simulated network/app processing delay so concurrency batching is measurable
    setTimeout(() => {
      if (req.url.startsWith('/fail-toggle') && simulatedFailMode) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Simulated 500 Internal Server Error');
      } else {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end('Mock App Awake');
      }
      currentConcurrent--;
    }, 10);
  });

  await new Promise(resolve => mockServer.listen(0, '127.0.0.1', resolve));
  const mockPort = mockServer.address().port;

  const testUser = await User.create({
    email: `sched_bench_${Date.now()}@test.edu`,
    passwordHash: 'hash',
  });

  const workloads = [10, 50, 100, 250, 500];
  const workloadResults = [];

  for (const count of workloads) {
    // Reset collections for clean workload
    await Ping.deleteMany({});
    await Site.deleteMany({});

    const siteDocs = Array.from({ length: count }, (_, i) => ({
      userId: testUser._id,
      name: `SimSite-${i}`,
      url: `http://site-${i}.bench.local:${mockPort}/health`,
      intervalMin: [5, 10, 14][i % 3],
      active: true,
      verified: true,
      verifyToken: `sleepnot_bench_${i}`,
      lastPingAt: null,
    }));
    await Site.insertMany(siteDocs);

    // 1 Warm-up run
    domainLastPingMap.clear();
    await runPingCycle();

    // 5 Measured runs
    const cycleTimes = [];
    let peakRssMb = 0;
    let peakHeapMb = 0;
    let totalCpuMs = 0;

    for (let r = 0; r < 5; r++) {
      // Reset due state so all N sites are due in this cycle
      await Site.updateMany({ userId: testUser._id }, { $set: { lastPingAt: null } });
      domainLastPingMap.clear();
      peakConcurrent = 0;
      totalMockRequests = 0;

      const cpuBefore = process.cpuUsage();
      const t0 = performance.now();
      await runPingCycle();
      const elapsed = performance.now() - t0;
      const cpuAfter = process.cpuUsage(cpuBefore);

      const mem = process.memoryUsage();
      peakRssMb = Math.max(peakRssMb, mem.rss / (1024 * 1024));
      peakHeapMb = Math.max(peakHeapMb, mem.heapUsed / (1024 * 1024));
      totalCpuMs += (cpuAfter.user + cpuAfter.system) / 1000;
      cycleTimes.push(elapsed);
    }

    const pingCountAfter = await Ping.countDocuments({});
    const expectedPings = count * 6; // 1 warmup + 5 measured runs

    workloadResults.push({
      simulatedSites: count,
      cycleTime: calcStats(cycleTimes),
      observedPeakConcurrency: peakConcurrent,
      configuredConcurrencyLimit: 20,
      pingsRecorded: pingCountAfter,
      expectedPings,
      accuracyPct: Number(((pingCountAfter / expectedPings) * 100).toFixed(2)),
      avgCpuTimePerCycleMs: Number((totalCpuMs / 5).toFixed(2)),
      peakRssMb: Number(peakRssMb.toFixed(2)),
      peakHeapUsedMb: Number(peakHeapMb.toFixed(2)),
      throughputSitesPerSec: Number(((count / (cycleTimes.reduce((a, b) => a + b, 0) / 5)) * 1000).toFixed(2)),
    });
  }

  // Test Downtime Detection & Recovery Detection Latency/Accuracy
  await Ping.deleteMany({});
  await Site.deleteMany({});
  const alertSite = await Site.create({
    userId: testUser._id,
    name: 'Alert Detection Site',
    url: `http://alert-site.bench.local:${mockPort}/fail-toggle`,
    intervalMin: 5,
    active: true,
    verified: true,
    verifyToken: 'sleepnot_alert_test',
  });

  const payload = () => ({
    ...alertSite.toObject(),
    _id: alertSite._id,
    id: alertSite._id.toString(),
    user_email: testUser.email,
    user_alert_pref: true,
  });

  // Simulate 4 consecutive failures
  simulatedFailMode = true;
  const failTransitions = [];
  for (let attempt = 1; attempt <= 4; attempt++) {
    const freshSite = await Site.findById(alertSite._id);
    const t0 = performance.now();
    await pingSite({
      ...freshSite.toObject(),
      _id: freshSite._id,
      id: freshSite._id.toString(),
      user_email: testUser.email,
      user_alert_pref: true,
    });
    const dt = performance.now() - t0;
    const after = await Site.findById(alertSite._id);
    failTransitions.push({
      attempt,
      consecutiveFails: after.consecutiveFails,
      alertSent: after.alertSent,
      lastStatus: after.lastStatus,
      detectionLatencyMs: Number(dt.toFixed(2)),
    });
  }

  // Simulate recovery
  simulatedFailMode = false;
  const preRecovery = await Site.findById(alertSite._id);
  const recT0 = performance.now();
  await pingSite({
    ...preRecovery.toObject(),
    _id: preRecovery._id,
    id: preRecovery._id.toString(),
    user_email: testUser.email,
    user_alert_pref: true,
  });
  const recLatencyMs = performance.now() - recT0;
  const postRecovery = await Site.findById(alertSite._id);

  const output = {
    timestamp: new Date().toISOString(),
    workloadResults,
    downtimeAndRecoveryDetection: {
      failTransitions,
      recoveryTransition: {
        consecutiveFails: postRecovery.consecutiveFails,
        alertSent: postRecovery.alertSent,
        lastStatus: postRecovery.lastStatus,
        recoveryLatencyMs: Number(recLatencyMs.toFixed(2)),
      },
      accurate3FailTrigger: failTransitions[1].alertSent === false && failTransitions[2].alertSent === true,
      noDuplicateAlertOn4thFail: failTransitions[3].consecutiveFails === 4 && failTransitions[3].alertSent === true,
      accurateRecoveryReset: postRecovery.consecutiveFails === 0 && postRecovery.alertSent === false,
    },
  };

  console.log(JSON.stringify(output, null, 2));

  await new Promise(resolve => mockServer.close(resolve));
  await teardownTestDb();
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
