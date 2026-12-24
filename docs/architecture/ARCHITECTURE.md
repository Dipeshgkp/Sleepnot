# Sleepnot — System Architecture

This document describes the **actual implemented architecture** of Sleepnot across the React frontend, Express 5 backend, MongoDB data layer, background cron scheduler, and SSRF security boundary.

---

## 1. High-Level System Architecture

Sleepnot is deployed as a **unified single-port Node.js application** in production (`server/src/app.js` serves both `/api/*` and the compiled `client/dist/` SPA) and runs `node-cron` background jobs inside the same Node.js process (`server/src/index.js`).

```mermaid
flowchart TB
    Browser["Client Browser\n(React 19 + Vite + Tailwind v4 + Recharts)"]
    Target["Monitored Free-Tier Services\n(Render / Koyeb / Railway)"]
    SMTP["SMTP Server\n(Nodemailer)"]
    DB[("MongoDB Atlas\nusers | sites | pings | blocklists")]

    subgraph Process["Node.js + Express 5 Process (server/src)"]
        App["Express App\n(Helmet, CORS, 64KB Body Limit, CSRF Origin Check)"]
        Routes["REST Routers\n(/api/auth, /api/sites, /api/contact, /api/status, /api/health)"]
        AuthMW["JWT Auth Middleware\n(httpOnly cookie / Bearer + tokenVersion)"]
        Sched["Scheduler Service\n(node-cron 60s + p-limit(20) + 10m Self-Ping)"]
        PingSvc["Ping & Alert State Machine\n(3-fail down / recovery)"]
        SafeFetch["fetchSafe + SSRF Shield\n(Socket dns.lookup + Redirect Check + 64KB Cap)"]
    end

    Browser <-->|"HTTPS JSON + httpOnly Cookie"| App
    App --> Routes
    Routes --> AuthMW --> DB
    Sched -->|"1-min cron"| DB
    Sched -->|"Bounded concurrency (20)"| PingSvc
    PingSvc --> SafeFetch
    SafeFetch -->|"HTTP GET (Sleepnot/1.0)"| Target
    PingSvc -->|"Record Ping & Update Site"| DB
    PingSvc -->|"Down / Recovery Alerts"| SMTP
    Sched -->|"10-min self-ping /api/health"| Routes
```

---

## 2. Frontend Architecture (`client/src/`)

- **Routing & Guards (`client/src/App.jsx`):** Uses `react-router-dom` with `ProtectedRoute` (`/dashboard`, `/settings`) and `PublicRoute` (`/login`, `/signup`, `/forgot-password`, `/reset-password`), wrapped in `ErrorBoundary`, `ThemeProvider` (`sleepnot-theme` in `localStorage`), and `AuthProvider`.
- **API Client (`client/src/services/api.js`):** Centralized `fetch` wrapper targeting `/api` with `credentials: 'include'` so `httpOnly` session cookies are sent automatically. In development, `client/vite.config.js` proxies `/api` to `http://localhost:5000`.
- **Visualization (`client/src/components/ResponseTimeChart.jsx`):** Renders SVG latency sparklines (`AreaChart` from `recharts`) using the last 10 pings returned per site.

---

## 3. REST API Request Lifecycle (`server/src/`)

1. **Proxy Trust & Security Headers (`app.js`):** `app.set('trust proxy', 1)` ensures `req.ip` reflects the client IP behind Render's reverse proxy. `helmet` sets HTTP security headers (with CSP disabled to allow chart rendering).
2. **CORS & Body Parsing (`app.js`):** Whitelists `APP_URL`, `CLIENT_URL`, `FRONTEND_URL`, and local dev origins with `credentials: true`; caps JSON/URL-encoded payloads at `64kb`.
3. **Cookie & CSRF Protection (`middleware/csrf.js`):** For state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) authenticated via `httpOnly` cookie (without `Authorization: Bearer`), validates `Origin` or `Referer` against allowed origins and rejects cross-site requests with `403`.
4. **Rate Limiting (`middleware/rateLimiters.js`):**
   - `authLimiter`: 20 req / 15 min per IP
   - `forgotPasswordIpLimiter`: 5 req / hr per IP
   - `forgotPasswordEmailLimiter`: in-memory sliding window, 5 req / hr per email
   - `verifyLimiter`: 30 req / 15 min per IP
   - `pingNowLimiter`: 10 req / min per IP
   - `contactLimiter`: 5 req / hr per IP
5. **Authentication (`middleware/auth.js`):** Extracts JWT from `req.cookies.token` (or `Bearer` header), verifies signature, loads `User`, and checks `decoded.tokenVersion >= user.tokenVersion` to enforce immediate session revocation on password reset/change.
6. **Input Validation (`middleware/validate.js`):** Parses `req.body` with Zod schemas, returning `400` on invalid types (preventing NoSQL object injection).
7. **Central Error Handling (`middleware/errorHandler.js`):** Maps `ZodError` -> `400`, Mongoose `CastError` -> `404`, CORS errors -> `403`, and hides stack traces in production.

---

## 4. Monitoring Scheduler, Prioritization & Bounded Concurrency

Implemented in `server/src/services/scheduler.service.js`:

1. **Cron Schedules:**
   - `* * * * *` (every 60s): `runPingCycle()`
   - `*/10 * * * *` (every 10m): `runSelfPing()` -> `GET ${APP_URL}/api/health`
   - `0 0 * * *` (daily midnight): `runDailyCleanup()` fallback pruning pings `> 7` days old
2. **Blocklist Pre-Fetch:** Fetches all blocked domains once per cycle (`Blocklist.getBlockedDomainSet()`) into a `Set` (`1` DB query per cycle) and checks exact + parent domain suffixes in $O(L)$ where $L$ is hostname label count.
3. **Starvation-Resistant Prioritization:** Sorts active, verified sites descending by overdue urgency ratio:
   $$\text{urgency} = \frac{\text{now} - \text{lastPingAt}}{\text{intervalMin} \times 60{,}000}$$
   This ensures a 5-minute site sharing a domain with a 14-minute site cannot repeatedly consume the 5-minute per-domain rate limit (`domainLastPingMap`) and starve the 14-minute site.
4. **Active Hours & Timing Drift Buffer:** `isWithinActiveHours()` supports both daytime (`09:00`–`22:00`) and overnight (`22:00`–`06:00`) windows. Interval checks subtract a `0.5`-minute (`30s`) buffer to avoid skipping cycles due to cron jitter.
5. **Bounded Concurrency:** `p-limit(20)` caps simultaneous outbound HTTP pings at `20` to prevent socket/file-descriptor exhaustion.

---

## 5. Per-User Asynchronous Mutex (`withUserLock`)

In `server/src/routes/sites.routes.js`, `withUserLock(userId, fn)` uses an in-memory `Map` of Promises to serialize concurrent `POST /api/sites` requests for the same user, preventing Time-of-Check to Time-of-Use (TOCTOU) race conditions from bypassing the 5-site quota or creating duplicate normalized URLs.

---

## 6. SSRF, DNS Rebinding, Redirect & OOM Protections

Implemented in `server/src/services/ssrf.service.js` and `server/src/services/fetchSafe.js`:

```mermaid
sequenceDiagram
    participant Caller as Ping / Verify Service
    participant Fetch as fetchSafe.js
    participant SSRF as ssrf.service.js
    participant DNS as Socket safeLookup
    participant Target as Target HTTP Server

    Caller->>Fetch: fetchSafe(url, timeout=30s, maxBytes=64KB)
    Fetch->>SSRF: validateUrlForSSRF(url)
    SSRF-->>Fetch: Protocol (http/https), no creds, DNS A/AAAA public IPs
    Fetch->>DNS: http.request(..., { lookup: safeLookup })
    DNS-->>Fetch: Re-verify resolved socket IP is not private/loopback/metadata
    Fetch->>Target: GET / (User-Agent: Sleepnot/1.0)
    alt 301/302/303/307/308 Redirect (hop < 3)
        Target-->>Fetch: Location header
        Fetch->>Fetch: Destroy stream & recurse fetchSafe(redirectUrl, hop + 1)
    else 2xx-5xx Response
        Target-->>Fetch: Data chunks
        Note over Fetch: If bytesRead > 64KB, res.destroy() immediately
        Fetch-->>Caller: { statusCode, responseMs, body, truncated }
    end
```

---

## 7. Downtime & Recovery State Machine

Implemented in `server/src/services/ping.service.js`:

```mermaid
stateDiagram-v2
    [*] --> Healthy: verified = true (fails=0, alertSent=false)
    Healthy --> Failing: Ping fails (ok=0, fails=1..2)
    Failing --> Healthy: Ping succeeds (fails=0)
    Failing --> DownAlerted: 3rd consecutive fail (fails>=3 && !alertSent)\nSend Down Email, alertSent=true
    DownAlerted --> DownAlerted: Subsequent fails (fails++, no duplicate email)
    DownAlerted --> Healthy: Ping succeeds (ok=1)\nSend Recovery Email, fails=0, alertSent=false
```

---

## 8. Database Schema & Indexing (`server/src/models/`)

- **`User`:** Unique `email` index, `passwordHash` (`bcryptjs`), `tokenVersion` (session invalidation), `passwordResetToken` / `passwordResetExpires` (`select: false`), `alertPreferences.downRecoveryEmails`.
- **`Site`:** `userId` ref, `intervalMin` (`5 | 10 | 14`), `active`, `verified`, `verifyToken`, composite index `{ active: 1, verified: 1 }`.
- **`Ping`:** `siteId` ref, `statusCode`, `responseMs`, `ok` (`0 | 1`), compound index `{ siteId: 1, createdAt: -1 }`, native TTL index on `createdAt` (`expires: '7d'`).
- **`Blocklist`:** Unique `domain` index; supports exact and parent-domain suffix matching.

---

## 9. Engineering Trade-Offs & Single-Instance Limitations

1. **In-Process Scheduler & Caches:** `node-cron`, `withUserLock`, `domainLastPingMap`, and `forgotPasswordEmailLimiter` live in Node.js process memory. Running multiple horizontal replicas behind a load balancer would execute duplicate cron ticks and allow cross-process quota races; scaling beyond 1 instance requires externalizing state/queues to Redis + BullMQ.
2. **24-Hour Uptime Calculation (`calculateUptime24h`):** Fetches all 24h `Ping` documents for a site into memory instead of using a MongoDB `$group` aggregation pipeline. Acceptable for small per-site ping volumes, but scales linearly with 24h ping count.
3. **Non-Transactional Cascade Deletes:** `DELETE /api/sites/:id` and `DELETE /api/auth/account` run sequential `deleteMany` / `deleteOne` operations rather than multi-document MongoDB transactions.
4. **Unauthenticated Abuse Opt-Out & Signup Email:** `POST /api/abuse/opt-out` prioritizes fast takedowns over domain-ownership proof; signup does not yet require email inbox verification.
