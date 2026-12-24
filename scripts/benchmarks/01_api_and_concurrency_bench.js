const http = require('http');
const path = require('path');
const { performance } = require('perf_hooks');

// Patch ssrf.service BEFORE loading app/routes so local mock URLs work in isolated benchmark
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
    if (parsed.hostname === '127.0.0.1' || parsed.hostname.endsWith('.bench.local')) {
      return { valid: true, hostname: parsed.hostname, resolvedIps: ['127.0.0.1'] };
    }
    return realSsrf.validateUrlForSSRF(rawUrl);
  },
};

const { setupTestDb, teardownTestDb } = require('../../server/test/testHelper');
const app = require('../../server/src/app');
const { User, Site, Ping } = require('../../server/src/models');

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
    p95Ms: Number(sorted[p95Idx].toFixed(2)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
    stdDevMs: Number(Math.sqrt(variance).toFixed(2)),
  };
}

async function benchEndpoint(name, fn, warmup = 3, runs = 25) {
  for (let i = 0; i < warmup; i++) {
    await fn();
  }
  const times = [];
  let errors = 0;
  for (let i = 0; i < runs; i++) {
    const t0 = performance.now();
    try {
      const ok = await fn();
      if (ok === false) errors++;
    } catch {
      errors++;
    }
    times.push(performance.now() - t0);
  }
  return {
    endpoint: name,
    ...calcStats(times),
    errors,
    errorRatePct: Number(((errors / runs) * 100).toFixed(2)),
  };
}

async function runConcurrencyTest(name, totalRequests, fn) {
  const startMem = process.memoryUsage().heapUsed;
  const t0 = performance.now();
  const results = await Promise.all(
    Array.from({ length: totalRequests }, async () => {
      const r0 = performance.now();
      try {
        const res = await fn();
        return { ok: res.ok, status: res.status, ms: performance.now() - r0 };
      } catch (err) {
        return { ok: false, status: 0, ms: performance.now() - r0, err: err.message };
      }
    })
  );
  const totalMs = performance.now() - t0;
  const endMem = process.memoryUsage().heapUsed;
  const okCount = results.filter(r => r.ok).length;
  const latencies = results.map(r => r.ms);
  return {
    test: name,
    totalRequests,
    succeeded: okCount,
    failed: totalRequests - okCount,
    errorRatePct: Number((((totalRequests - okCount) / totalRequests) * 100).toFixed(2)),
    totalWallTimeMs: Number(totalMs.toFixed(2)),
    throughputRps: Number(((totalRequests / totalMs) * 1000).toFixed(2)),
    latency: calcStats(latencies),
    heapDeltaMb: Number(((endMem - startMem) / (1024 * 1024)).toFixed(2)),
  };
}

async function main() {
  await setupTestDb();

  // Mock target server for auto_verify on site creation
  const mockTarget = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('OK');
  });
  await new Promise(resolve => mockTarget.listen(0, '127.0.0.1', resolve));
  const mockPort = mockTarget.address().port;

  // App server
  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  // Create test user & login
  const email = `bench_${Date.now()}@test.edu`;
  const password = 'BenchPassword123!';
  const signupRes = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, terms_accepted: true }),
  });
  const signupData = await signupRes.json();
  const token = signupData.token;
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  // Seed 5 sites with 50 pings each for realistic GET /api/sites & export-data benchmarks
  const siteIds = [];
  for (let i = 0; i < 5; i++) {
    const createRes = await fetch(`${baseUrl}/api/sites`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: `Bench Site ${i + 1}`,
        url: `http://127.0.0.1:${mockPort}/app-${i}`,
        interval_min: 10,
        auto_verify: false,
      }),
    });
    const d = await createRes.json();
    siteIds.push(d.site.id);
    const pings = Array.from({ length: 50 }, (_, j) => ({
      siteId: d.site.id,
      statusCode: 200,
      responseMs: 20 + (j % 30),
      ok: 1,
      createdAt: new Date(Date.now() - j * 60000),
    }));
    await Ping.insertMany(pings);
  }

  console.log('--- Running API Endpoint Latency Benchmarks (Warmup=3, Runs=25) ---');
  const apiBenchmarks = [];
  apiBenchmarks.push(await benchEndpoint('GET /api/health', async () => {
    const r = await fetch(`${baseUrl}/api/health`);
    return r.ok;
  }));
  apiBenchmarks.push(await benchEndpoint('GET /api/status', async () => {
    const r = await fetch(`${baseUrl}/api/status`);
    return r.ok;
  }));
  apiBenchmarks.push(await benchEndpoint('GET /api/auth/me', async () => {
    const r = await fetch(`${baseUrl}/api/auth/me`, { headers: authHeaders });
    return r.ok;
  }));
  apiBenchmarks.push(await benchEndpoint('POST /api/auth/login (bcrypt cost=10)', async () => {
    const r = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return r.ok;
  }, 1, 10)); // 10 runs to stay under authLimiter (20/15m)
  apiBenchmarks.push(await benchEndpoint('GET /api/sites (5 sites, 250 total pings)', async () => {
    const r = await fetch(`${baseUrl}/api/sites`, { headers: authHeaders });
    return r.ok;
  }));
  apiBenchmarks.push(await benchEndpoint('GET /api/sites/:id (50 pings)', async () => {
    const r = await fetch(`${baseUrl}/api/sites/${siteIds[0]}`, { headers: authHeaders });
    return r.ok;
  }));
  apiBenchmarks.push(await benchEndpoint('PATCH /api/sites/:id/toggle', async () => {
    const r = await fetch(`${baseUrl}/api/sites/${siteIds[0]}/toggle`, {
      method: 'PATCH',
      headers: authHeaders,
    });
    return r.ok;
  }));
  apiBenchmarks.push(await benchEndpoint('GET /api/auth/export-data (250 pings)', async () => {
    const r = await fetch(`${baseUrl}/api/auth/export-data`, { headers: authHeaders });
    return r.ok;
  }));

  console.log('--- Running Concurrency & Throughput Benchmarks ---');
  const concurrencyBenchmarks = [];
  for (const level of [10, 50, 100]) {
    concurrencyBenchmarks.push(
      await runConcurrencyTest(`GET /api/health (${level} concurrent)`, level, () =>
        fetch(`${baseUrl}/api/health`)
      )
    );
  }
  for (const level of [10, 50, 100]) {
    concurrencyBenchmarks.push(
      await runConcurrencyTest(`GET /api/sites (${level} concurrent)`, level, () =>
        fetch(`${baseUrl}/api/sites`, { headers: authHeaders })
      )
    );
  }

  console.log('--- Running Async Mutex (withUserLock) Race Condition Test ---');
  // Create a fresh user with 0 sites and fire 20 simultaneous POST /api/sites requests
  const raceEmail = `race_${Date.now()}@test.edu`;
  const raceSignup = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: raceEmail, password, terms_accepted: true }),
  });
  const raceToken = (await raceSignup.json()).token;
  const raceResults = await Promise.all(
    Array.from({ length: 20 }, (_, idx) =>
      fetch(`${baseUrl}/api/sites`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${raceToken}`,
        },
        body: JSON.stringify({
          name: `Race Site ${idx}`,
          url: `http://127.0.0.1:${mockPort}/race-${idx}`,
          interval_min: 10,
          auto_verify: false,
        }),
      }).then(r => r.status)
    )
  );
  const createdCount = raceResults.filter(s => s === 201).length;
  const rejectedCount = raceResults.filter(s => s === 400).length;

  // Duplicate URL concurrency test (same URL with/without trailing slash)
  const dupEmail = `dup_${Date.now()}@test.edu`;
  const dupSignup = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: dupEmail, password, terms_accepted: true }),
  });
  const dupToken = (await dupSignup.json()).token;
  const dupResults = await Promise.all(
    Array.from({ length: 5 }, (_, idx) =>
      fetch(`${baseUrl}/api/sites`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${dupToken}`,
        },
        body: JSON.stringify({
          name: `Dup Site ${idx}`,
          url: idx % 2 === 0 ? `http://127.0.0.1:${mockPort}/same-app` : `http://127.0.0.1:${mockPort}/same-app/`,
          interval_min: 10,
          auto_verify: false,
        }),
      }).then(r => r.status)
    )
  );

  const output = {
    timestamp: new Date().toISOString(),
    nodeVersion: process.version,
    apiBenchmarks,
    concurrencyBenchmarks,
    mutexRaceTest: {
      concurrentRequests: 20,
      quotaLimit: 5,
      created201: createdCount,
      rejected400: rejectedCount,
      passed: createdCount === 5 && rejectedCount === 15,
    },
    duplicateUrlConcurrencyTest: {
      concurrentRequests: 5,
      created201: dupResults.filter(s => s === 201).length,
      rejected400: dupResults.filter(s => s === 400).length,
      passed: dupResults.filter(s => s === 201).length === 1 && dupResults.filter(s => s === 400).length === 4,
    },
  };

  console.log(JSON.stringify(output, null, 2));

  await new Promise(resolve => server.close(resolve));
  await new Promise(resolve => mockTarget.close(resolve));
  await teardownTestDb();
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
