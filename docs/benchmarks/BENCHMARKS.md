# Sleepnot — Performance, Scalability & Security Benchmarks

This document preserves the **original recorded benchmark results** (from `scripts/benchmarks/results/`) and records **new post-optimization benchmarks** separately.

> **Important Scope Disclosure:** All measurements below were executed in an **isolated local test environment** using `mongodb-memory-server` and local `127.0.0.1` mock HTTP servers. They represent controlled synthetic workloads—**not** live production traffic, real external internet latency, or production MongoDB Atlas cluster performance.

---

## 1. Test Environment

| Component | Specification |
|---|---|
| **CPU** | AMD Ryzen 7 7735HS with Radeon Graphics (8 Cores / 16 Logical Processors) |
| **RAM** | 15.19 GB |
| **OS** | Microsoft Windows 11 Home Single Language |
| **Runtime** | Node.js `v22.19.0`, npm `10.9.3` |
| **Database (Isolated)** | `mongodb-memory-server` (WiredTiger in-memory instance; `11.3.0` for initial baseline, `12.1.0` for post-optimization verification) |
| **Mock HTTP Target** | Local Node.js `http.createServer` on `127.0.0.1` (`10 ms` simulated processing delay for scheduler tests) |

---

## 2. Benchmark Methodology & Mocking Disclosure

- **Warm-up & Repeated Runs:**
  - API latency: `3` warm-up calls + `25` measured runs (`10` runs for `POST /api/auth/login` to stay within `authLimiter`).
  - Scheduler workloads (`10, 50, 100, 250, 500` simulated sites): `1` warm-up cycle + `5` measured cycles, resetting `lastPingAt` and `domainLastPingMap` between runs.
  - Database telemetry queries (`1k, 5k, 10k, 25k` docs): `1` warm-up + `10` measured runs.
  - Blocklist optimization (`500` hostnames vs `50` blocked domains): `1` warm-up + `5` measured runs.
- **In-Process Benchmark Stubs:** In `01_api_and_concurrency_bench.js` and `02_scheduler_and_monitoring_bench.js` only, `ssrf.service.js` (and `dns.lookup` in `02`) was patched in-memory inside the benchmark process to allow `*.bench.local` / `127.0.0.1` mock endpoints. Unmodified SSRF protection was tested separately in `03_database_and_security_bench.js`. Production code is completely unaffected.

---

## 3. Historical Baseline Results (Pre-Optimization, `2026-12-22`)

Raw outputs preserved in:
- `scripts/benchmarks/results/01_api_results.txt`
- `scripts/benchmarks/results/02_scheduler_results.txt`
- `scripts/benchmarks/results/03_db_security_results.txt`

### 3.1 API Endpoint Latency (`01_api_and_concurrency_bench.js`)

| Endpoint | Workload | Runs | Min (ms) | Avg (ms) | Median (ms) | P95 (ms) | Max (ms) | Error Rate |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| `GET /api/health` | Public liveness | 25 | 0.93 | 1.36 | 1.26 | 1.93 | 3.18 | 0.00% |
| `GET /api/status` | Public metrics | 25 | 0.80 | 1.13 | 1.08 | 1.52 | 2.02 | 0.00% |
| `GET /api/auth/me` | JWT + User lookup | 25 | 2.98 | 4.18 | 4.14 | 5.64 | 6.25 | 0.00% |
| `POST /api/auth/login` | `bcrypt` cost=10 | 10 | 62.52 | 65.70 | 65.80 | 69.56 | 69.56 | 0.00% |
| `GET /api/sites` | 5 sites, 250 pings | 25 | 9.16 | 11.89 | 11.84 | 14.11 | 14.65 | 0.00% |
| `GET /api/sites/:id` | 1 site, 50 pings | 25 | 6.17 | 7.66 | 7.72 | 9.02 | 9.19 | 0.00% |
| `PATCH /api/sites/:id/toggle` | Single doc update | 25 | 3.93 | 5.53 | 5.47 | 7.06 | 7.17 | 0.00% |
| `GET /api/auth/export-data` | 5 sites, 250 pings | 25 | 8.71 | 10.20 | 9.70 | 12.91 | 16.51 | 0.00% |

### 3.2 Concurrent API Throughput & Mutex Safety (`01_api_and_concurrency_bench.js`)

- `GET /api/health` (`10 / 50 / 100` concurrent): **856.20 / 1,012.10 / 775.03 RPS** (`0%` error rate).
- `GET /api/sites` (`10 / 50 / 100` concurrent): **73.80 / 112.32 / 117.88 RPS** (`0%` error rate).
- **Async Mutex (`withUserLock`):** **20 concurrent `POST /api/sites` requests** -> **5 created (`201`), 15 rejected (`400`)** (`0` quota leaks).
- **Duplicate URL Concurrency:** **5 concurrent `POST /api/sites` requests** (`/same-app` & `/same-app/`) -> **1 created (`201`), 4 rejected (`400`)**.

### 3.3 Scheduler Scaling (`02_scheduler_and_monitoring_bench.js`)

| Simulated Sites | Avg Cycle (ms) | Median (ms) | P95 (ms) | Peak Concurrency | Throughput (sites/s) | Peak RSS (MB) | Pings Recorded (Warmup + 5 Runs) |
|---:|---:|---:|---:|---:|---:|---:|---:|
| **10** | 66.38 | 65.81 | 73.80 | 10 / 20 | 150.64 | 96.20 | 60 / 60 (100%) |
| **50** | 209.91 | 199.68 | 248.33 | 20 / 20 | 238.20 | 105.70 | 300 / 300 (100%) |
| **100** | 428.37 | 394.01 | 607.67 | 20 / 20 | 233.44 | 110.58 | 600 / 600 (100%) |
| **250** | 891.37 | 891.25 | 936.18 | 20 / 20 | 280.47 | 116.18 | 1,500 / 1,500 (100%) |
| **500** | **1,641.49** | 1,586.88 | 1,879.28 | **20 / 20** | **304.60** | **121.48** | **3,000 / 3,000 (100%)** |

### 3.4 Database Telemetry Query Scaling (`03_db_security_bench.js`)

| Telemetry Records | `recent10Query` Avg (ms) | `IXSCAN` Keys / Docs | `uptime24hQuery` Avg (ms) | Notes |
|---:|---:|---:|---:|---|
| **1,000** | 1.89 | 10 / 10 | 6.13 | Indexed `LIMIT 10` vs full 24h fetch |
| **5,000** | 1.57 | 10 / 10 | 20.64 | `uptime24hQuery` scales linearly $O(M)$ |
| **10,000** | 2.09 | 10 / 10 | 43.99 | Compound index `{ siteId: 1, createdAt: -1 }` |
| **25,000** | **2.20** | **10 / 10** | **99.39** | `recent10Query` remains $O(\log N + k)$ |

- **TTL Index:** `expireAfterSeconds: 604800` (7 days) verified; `runDailyCleanup()` pruned 50 expired 8-day-old records in `4.83 ms`.
- **SSRF & OOM:** **15/15** isolated SSRF vectors blocked (`0.39 ms` avg); `512 KB` stream aborted at `65,400` bytes (`< 64 KB`).

---

## 4. Post-Optimization Benchmark: Blocklist Query Optimization (`2026-12-24`)

Previously, `runPingCycle()` called `Blocklist.find({})` once per candidate site ($O(N)$ DB queries and $O(N \cdot B)$ scans). We replaced this with `Blocklist.getBlockedDomainSet()` (1 query per cycle into a `Set`) + `Blocklist.isHostnameInSet()` ($O(L)$ where $L$ = domain label count).

| Metric (500 Hostnames, 50 Blocked Domains, 5 Runs) | Baseline (`04_blocklist_baseline.txt`) | Optimized (`04_blocklist_optimized.txt`) | Change |
|---|---:|---:|---|
| **DB Queries per Cycle** | `500` | **`1`** | **-99.8%** |
| **Min Execution Time** | `439.08 ms` | **`2.61 ms`** | **168x faster** |
| **Avg Execution Time** | `584.96 ms` | **`3.25 ms`** | **180x faster** |
| **Max Execution Time** | `737.93 ms` | **`4.25 ms`** | **173x faster** |
| **Correctness (Hits / Expected)** | `50 / 50` | **`50 / 50`** | Exact & subdomain preserved |

---

## 5. Reproduction Commands

```powershell
# 1. Run API & concurrency benchmark
node scripts/benchmarks/01_api_and_concurrency_bench.js

# 2. Run scheduler scaling benchmark (10-500 simulated sites)
node scripts/benchmarks/02_scheduler_and_monitoring_bench.js

# 3. Run database index, TTL & SSRF benchmark
node scripts/benchmarks/03_database_and_security_bench.js

# 4. Run blocklist lookup benchmark
node scripts/benchmarks/04_blocklist_bench.js
```
