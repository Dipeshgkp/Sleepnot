const { performance } = require('perf_hooks');
const { setupTestDb, teardownTestDb } = require('../../server/test/testHelper');
const { Blocklist, Site, User } = require('../../server/src/models');

async function main() {
  await setupTestDb();
  await Blocklist.syncIndexes();

  const user = await User.create({ email: `bl_bench_${Date.now()}@test.edu`, passwordHash: 'hash' });

  // Seed 50 blocklist entries
  const blockedDocs = Array.from({ length: 50 }, (_, i) => ({
    domain: `blocked-domain-${i}.example.org`,
    reason: 'Benchmark opt-out',
  }));
  await Blocklist.insertMany(blockedDocs);

  // Seed 500 hostnames (450 allowed, 50 matching exact or subdomain of blocklist)
  const hostnames = Array.from({ length: 500 }, (_, i) => {
    if (i % 10 === 0) {
      const idx = (i / 10) % 50;
      return i % 20 === 0 ? `blocked-domain-${idx}.example.org` : `sub.blocked-domain-${idx}.example.org`;
    }
    return `allowed-app-${i}.onrender.com`;
  });

  // Warm-up
  await Blocklist.isDomainBlocked(hostnames[0]);

  // Measure 5 runs of 500 checks
  const times = [];
  let blockedHits = 0;
  for (let r = 0; r < 5; r++) {
    blockedHits = 0;
    const t0 = performance.now();
    if (typeof Blocklist.getBlockedDomainSet === 'function') {
      // Optimized cycle-level batch path
      const blockedSet = await Blocklist.getBlockedDomainSet();
      for (const h of hostnames) {
        if (Blocklist.isHostnameInSet(h, blockedSet)) blockedHits++;
      }
    } else {
      // Baseline per-site full-scan path
      for (const h of hostnames) {
        if (await Blocklist.isDomainBlocked(h)) blockedHits++;
      }
    }
    times.push(performance.now() - t0);
  }

  const sorted = [...times].sort((a, b) => a - b);
  const avg = sorted.reduce((a, b) => a + b, 0) / sorted.length;
  console.log(JSON.stringify({
    mode: typeof Blocklist.getBlockedDomainSet === 'function' ? 'optimized_per_cycle_set' : 'baseline_per_site_find_all',
    hostnamesCheckedPerCycle: hostnames.length,
    blocklistSize: 50,
    blockedHits,
    expectedHits: 50,
    runs: 5,
    minMs: Number(sorted[0].toFixed(2)),
    avgMs: Number(avg.toFixed(2)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
    dbQueriesPerCycle: typeof Blocklist.getBlockedDomainSet === 'function' ? 1 : 500,
  }, null, 2));

  await teardownTestDb();
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
