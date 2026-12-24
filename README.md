# Sleepnot

**Automated website monitoring engine with concurrent HTTP scheduling, uptime tracking, downtime detection, and recovery notifications.**

[![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)

---

## Project Overview

Free-tier PaaS platforms (such as Render, Koyeb, and Railway) spin down inactive web services after a period of idle time, causing ~50-second cold-start delays when a user, recruiter, or evaluator opens a deployed project.

**Sleepnot** is a full-stack keep-alive monitoring application that schedules periodic HTTP `GET` checks on user-configured intervals (`5`, `10`, or `14` minutes), records latency and 24-hour uptime telemetry, and dispatches deduplicated downtime and recovery email alerts.

> **Platform Etiquette Notice:** Sleepnot does not guarantee continuous availability or override hosting provider usage limits or monthly instance-hour quotas. Users can configure custom active hours (including overnight rest windows) so non-critical services sleep when not needed.

### Live Demo

- **Production URL:** [https://sleepnot.onrender.com/](https://sleepnot.onrender.com/)

---

## Key Features

- **Scheduled Keep-Alive Engine (`node-cron` + `p-limit`):** Runs a 60-second cron loop with bounded concurrency (`20` simultaneous HTTP requests), urgency-based task prioritization, custom active hours (`HH:MM`), and a 5-minute per-domain rate limit.
- **Website Monitoring Lifecycle:** Supports `5` monitored sites per user, pause/resume toggling, manual `ping-now` triggers (for verified sites only), smart URL normalization to block duplicates, and two-mode site verification (zero-code reachability check or cryptographic `sleepnot_*` token via route, `.well-known` file, or HTML `<meta>` tag).
- **Downtime Detection & Recovery Alerts:** Finite-state-machine alerting dispatches a downtime email after `3` consecutive failed pings and a recovery email when the service returns `2xx`/`3xx`, preventing duplicate alerts during prolonged outages.
- **SSRF & DNS Rebinding Protection:** Multi-layer outbound validation blocks private IPv4/IPv6 CIDR ranges, cloud metadata (`169.254.169.254`), non-HTTP schemes, socket-level DNS rebinding, unsafe HTTP redirects, and oversized payloads (`64 KB` stream abort cap).
- **MongoDB Persistence & Auto-Pruning:** Stores users, sites, blocklists, and ping telemetry in MongoDB with compound indexes and a native 7-day TTL index (`expires: '7d'`).
- **Authentication & Data Controls:** `httpOnly` JWT cookies (`SameSite=Lax` for same-origin deployments), `bcryptjs` password hashing, single-use SHA-256 password reset tokens with `tokenVersion` session invalidation, JSON data export, and cascade account deletion.
- **Domain Opt-Out & Public Pages:** Includes an interactive walkthrough with demonstration video (`client/public/demo_video.mp4`), Light/Dark theme switcher, `/status`, `/faq`, `/contact` (with honeypot anti-spam), and `/abuse` domain opt-out.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, React Router 7, Tailwind CSS v4, Recharts, Lucide Icons, React Helmet Async |
| **Backend** | Node.js, Express 5, `node-cron`, `p-limit` (concurrency: 20), Zod, Nodemailer |
| **Database** | MongoDB / MongoDB Atlas via Mongoose 9 (compound & 7-day TTL indexes) |
| **Security** | `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, custom CSRF origin check, socket-level `ssrf.service` & `fetchSafe` |
| **Testing & Linting** | Vitest, React Testing Library, JSDOM, `mongodb-memory-server`, `oxlint` |
| **Deployment** | Unified single-port Node.js + Express server serving `client/dist/` on Render (`trust proxy: 1`) |

---

## System Architecture

See [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md) for detailed component diagrams, request lifecycles, and trade-offs.

```mermaid
flowchart LR
    Client["React 19 SPA\n(Vite + Tailwind)"] <-->|"HTTPS JSON + httpOnly Cookie"| API["Express 5 REST API\n(21 Endpoints)"]
    API <--> DB[("MongoDB Atlas\nusers | sites | pings | blocklists")]
    Sched["node-cron Scheduler\n(p-limit=20, 60s tick)"] <--> DB
    Sched --> Fetch["fetchSafe + SSRF Shield\n(Socket dns.lookup + 64KB cap)"]
    Fetch -->|"HTTP GET (Sleepnot/1.0)"| Targets["Monitored Services"]
    Sched -->|"3-Fail / Recovery"| SMTP["Nodemailer SMTP"]
```

---

## Technical Implementation & Algorithms

- **REST API Architecture:** 21 unique REST endpoints across `auth.routes.js`, `sites.routes.js`, and `contact.routes.js` plus `/api/health`, guarded by `authMiddleware`, Zod `validateBody`, `csrfOriginProtection`, and route-specific rate limiters.
- **Data Structures & Algorithms:**
  - **Priority Scheduling ($O(N \log N)$):** Sorts due sites by `(now - lastPingAt) / intervalMs` descending so high-frequency monitors on a shared domain cannot starve 14-minute monitors behind the 5-minute domain rate limit.
  - **Hash Maps & Sets ($O(1)$ / $O(L)$):** `domainLastPingMap` (`Map`) for domain cooldowns, `userCreationLocks` (`Map<userId, Promise>`) for per-user async mutexes, `emailAttemptsMap` for sliding-window password-reset throttling, and `Blocklist.getBlockedDomainSet()` (`Set`) for per-cycle domain/subdomain matching.
  - **Finite-State Machine:** Tracks `consecutiveFails` and `alertSent` transitions in `ping.service.js` to deduplicate downtime and recovery notifications.
  - **Recursive Redirect Validation:** `fetchSafe.js` re-validates every `301`/`302`/`303`/`307`/`308` redirect hop (max `3` hops) against the SSRF shield.
- **Database Design:** Four Mongoose collections (`User`, `Site`, `Ping`, `Blocklist`) using `{ active: 1, verified: 1 }` on `Site` for scheduler queries, `{ siteId: 1, createdAt: -1 }` on `Ping` for $O(\log N + k)$ recent-ping lookups, and a `7`-day TTL index (`expireAfterSeconds: 604800`) on `Ping.createdAt`.

---

## Verified Performance Benchmarks

> **Scope Note:** All benchmarks below were measured locally using `mongodb-memory-server` and controlled `127.0.0.1` mock HTTP endpoints (AMD Ryzen 7 7735HS, 15.19 GB RAM, Node.js `v22.19.0`). They do **not** represent live production traffic or public internet latency. Full methodology and raw logs are in [docs/benchmarks/BENCHMARKS.md](docs/benchmarks/BENCHMARKS.md).

- **Scheduler Throughput (10 to 500 Simulated Sites, 10 ms Mock Latency, 1 Warmup + 5 Runs):** Monitored **500 simulated sites** in **1,641.49 ms avg per cycle** (`304.60 sites/sec`), recording **3,000/3,000 test pings** (`100%` accuracy) with peak concurrency capped at **20 HTTP requests** and **121.48 MB peak RSS**.
- **Compound Index Query Latency (`1,000` to `25,000` Ping Records):** `recent10Query` (`LIMIT 10` on `{ siteId: 1, createdAt: -1 }`) averaged **2.20 ms** at **25,000 records** (`IXSCAN` examining `10` keys / `10` docs).
- **Blocklist Optimization (500 Hostnames vs. 50 Blocked Domains):** Reduced per-cycle blocklist queries from `500` DB queries (`584.96 ms` avg) to **`1` DB query** (`3.25 ms` avg, **180x faster**).
- **Async Mutex & Security:** **20 concurrent `POST /api/sites` requests** yielded `5` created (`201`) and `15` rejected (`400`) with zero quota leaks; **15/15** isolated SSRF vectors were blocked (`0.39 ms` avg) and a `512 KB` stream bomb was aborted at `65,400` bytes.

---

## Security Considerations

- **Implemented Protections:** `bcryptjs` hashing (cost 10), `httpOnly` + `SameSite=Lax` JWT cookies (configurable `SameSite=None` only when cross-origin frontend env vars are set), CSRF `Origin`/`Referer` validation on cookie-authenticated state changes, `tokenVersion` session invalidation, `zod` input validation (blocking NoSQL object injection and `<`/`>` in site names), IDOR ownership scoping (`{ _id, userId }`), `helmet`, `trust proxy: 1`, and socket-level SSRF + DNS rebinding protection.
- **Disclosed Limitations:** `POST /api/abuse/opt-out` is currently unauthenticated (fast abuse takedown trade-off); user signup does not yet require email inbox verification before receiving alerts; in-memory mutexes, caches, and rate limiters are single-process only.

---

## Installation & Local Development

### Prerequisites
- **Node.js** `>= 20` (tested on `v22.19.0`) and **npm**
- **MongoDB** (local instance or MongoDB Atlas URI)

### Setup & Startup

```bash
# 1. Clone and install dependencies
git clone https://github.com/Dipeshgkp/Sleepnot.git
cd Sleepnot
npm run install:all

# 2. Configure server environment
cp .env.example server/.env
# Edit server/.env and set MONGODB_URI and JWT_SECRET (min 32 chars in production)

# 3. Option A: Development mode (two terminals)
npm run dev:server   # Backend API on http://localhost:5000
npm run dev:client   # Vite HMR frontend on http://localhost:5173 (proxies /api -> 5000)

# 4. Option B: Unified production build (single port 5000)
npm run build:client
npm start
```

> **Legacy SQLite Migration:** `server/scripts/migrate-sqlite-to-mongo.js` is preserved as a historical migration utility for transferring legacy local SQLite data into MongoDB Atlas. Do not run it against production databases without backups.

---

## Testing

All automated tests run in complete isolation using `mongodb-memory-server` (no external DB or production credentials required):

```bash
# Backend: 6 integration & security test suites (SSRF, CSRF, cookies, blocklist, auth, scheduler)
npm --prefix server test

# Frontend: 6 Vitest files (23 component/flow tests) + oxlint + production build
npm --prefix client test
npm --prefix client run lint
npm --prefix client run build
```

---

## Project Structure

```text
Sleepnot/
├── client/                     # React 19 + Vite + Tailwind CSS v4 frontend
│   ├── public/                 # Vector logos, favicon, manifest, annotated demo_video.mp4
│   └── src/
│       ├── components/         # Navbar, Footer, SiteCard, ResponseTimeChart, VerificationModal
│       ├── context/            # AuthContext, ThemeContext
│       ├── pages/              # Landing, Dashboard, Settings, Info & Legal pages
│       ├── services/api.js     # Fetch client with credentials: 'include'
│       └── test/               # 6 Vitest test files (23 tests)
├── server/                     # Node.js + Express 5 backend
│   ├── scripts/                # Legacy SQLite-to-MongoDB migration script
│   ├── src/
│   │   ├── config/env.js       # Environment loader & production JWT guard
│   │   ├── db/db.js            # Mongoose connection manager
│   │   ├── middleware/         # auth, csrf, errorHandler, rateLimiters, validate
│   │   ├── models/             # User, Site, Ping (7d TTL), Blocklist
│   │   ├── routes/             # auth.routes.js, sites.routes.js, contact.routes.js
│   │   └── services/           # scheduler, ping, fetchSafe, ssrf, email
│   └── test/                   # 6 integration & penetration test suites
├── scripts/
│   ├── benchmarks/             # Reproducible performance & DB benchmark scripts + raw results
│   └── generate_annotated_video.py
├── docs/
│   ├── architecture/           # ARCHITECTURE.md
│   └── benchmarks/             # BENCHMARKS.md
├── .github/workflows/ci.yml    # GitHub Actions CI (lint, Vitest, build, server suites)
├── .env.example                # Authoritative environment variable template
└── package.json                # Root build & dev orchestration scripts
```

---

## Known Limitations

- **Single-Process State:** `node-cron`, `withUserLock`, `domainLastPingMap`, and `forgotPasswordEmailLimiter` reside in Node.js process memory; horizontal scaling requires externalizing state to Redis + BullMQ.
- **24h Uptime Query Scaling:** `calculateUptime24h()` fetches 24h `Ping` records into memory rather than using a MongoDB `$group` aggregation pipeline.
- **Unauthenticated Opt-Out & Unverified Signup Emails:** Documented in [Security Considerations](#security-considerations).

---

## Author

**Dipesh Yadav**  
- GitHub: [https://github.com/Dipeshgkp](https://github.com/Dipeshgkp)  
- LinkedIn: [https://linkedin.com/in/dipesh-yadav-6712b3308](https://linkedin.com/in/dipesh-yadav-6712b3308)
