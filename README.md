# ⚡ Sleepnot — Free-Tier Website Keep-Alive & Monitoring Engine

> **Sleepnot** is a full-stack, production-ready web application engineered to keep students' and indie developers' free-tier cloud deployments (Render, Koyeb, Railway, Fly.io) from sleeping by pinging them automatically on configurable intervals.

---

> [!TIP]
> ### 🔄 Built-in 10-Minute Self-Ping Keep-Alive
> Deploying Sleepnot itself on Render or other free-tier platforms? Sleepnot includes a **built-in self-ping keep-alive service**. Simply set your deployed URL in `APP_URL` (e.g., `https://sleepnot.onrender.com`). Every 10 minutes, Sleepnot automatically pings its own `/api/health` endpoint with a lightweight HTTP GET request, preventing Render free-tier instances from spinning down due to inactivity!

---

## 🚀 Features

- **Automated Keep-Alive Pings**: Periodic HTTP GET requests executed via `node-cron` with a 30s timeout and redirect following (up to 3 hops). Custom User-Agent: `Sleepnot/1.0`.
- **Built-in Self-Ping Engine**: Schedules an automated keep-alive ping every 10 minutes (`*/10 * * * *`) to `${APP_URL}/api/health`, keeping Sleepnot itself awake on free-tier hosting platforms like Render.
- **MongoDB Atlas & TTL Pruning**: Fully cloud-backed with Mongoose and MongoDB Atlas. Features a native 7-day TTL index (`expires: '7d'`) on ping logs for zero-maintenance automatic data expiration.
- **Abuse, SSRF & DNS Rebinding Shield**:
  - Socket-layer custom DNS lookup (`lookup`) that intercepts and verifies every resolved IP before TCP connections are established, completely neutralizing DNS rebinding attacks.
  - Blocks local loopback (`127.0.0.0/8`, `::1`), decimal/octal/hex representations (`http://2130706433`), private subnets (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), IPv4-mapped IPv6 (`::ffff:127.0.0.1`), link-local/cloud metadata (`169.254.169.254`, `fe80::/10`), multicast, and broadcast addresses.
  - Recursive open-redirect inspection: every HTTP 301/302/303 redirect hop is individually validated against the SSRF shield before being fetched.
  - Non-HTTP protocols (`file:`, `ftp:`, `gopher:`, `javascript:`) are rejected.
  - Per-user concurrency lock (`withUserLock`) preventing race-condition bypass of the 5-site quota.
  - Response stream abort cap (64 KB): prevents Out-Of-Memory (OOM) memory bombs from infinite or large target streams.
  - Unverified site manual ping block (`verified: false` cannot trigger pings, preventing DDoS exploitation).
  - Rate limiting with `express-rate-limit` and `trust proxy: 1` for accurate client IP identification on Render.
- **Ownership Verification (Multi-Framework & Zero-Code Meta Tag)**:
  - Every added site generates a unique cryptographic `verify_token` (`sleepnot_...`).
  - Supports two seamless verification paths:
    1. **Zero-Code Meta Tag & Static Files**: Paste `<meta name="sleepnot-verify" content="sleepnot_...">` inside your HTML `<head>` or upload `/.well-known/sleepnot-verify.txt`.
    2. **Dedicated Route Snippets**: One-click snippets and tailored AI prompts for **Express.js**, **Next.js (App Router)**, **Python (Flask)**, and **Python (FastAPI)** exposing `GET /sleepnot-verify`.
  - Pinging begins only after verification is confirmed to prevent DDoS exploitation and unauthorized keep-alive loops.
- **Configurable Intervals & Schedules**:
  - Choice of **5**, **10**, or **14** minutes intervals.
  - Optional custom active hours (e.g. 09:00 to 22:00) so services can rest at night according to provider etiquette.
  - Strict 5-minute per-domain rate limit to prevent accidental spamming.
- **Light & Dark Theme Support**:
  - Sleek modern UI defaulting to Light mode with an instant, persistent Sun/Moon toggle.
  - Zero-flash theme initialization syncing with `localStorage` (`sleepnot-theme`).
- **Concurrency & Telemetry**:
  - Controlled batching using `p-limit` (20 concurrent requests).
  - Telemetry logs (status code, latency in milliseconds, uptime percentage over 24h).
  - Interactive response-time charts powered by `recharts`.
- **Reliable Email Alerts**:
  - Nodemailer integration with SMTP credentials.
  - Dispatches an alert when a site suffers 3 consecutive failed pings.
  - Dispatches a recovery notification once the site is back online.
  - Deduplicated alerting (never sends duplicate emails during continuous downtime).
  - Built-in graceful console logger fallback when SMTP is not configured.
- **Modern Security & Auth**:
  - Passwords hashed with `bcryptjs`.
  - JWT tokens stored in `httpOnly` secure cookies.
  - Helmet HTTP security headers, CORS protection, and rate limiting on authentication routes.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Node.js, Express 5 |
| **Database** | MongoDB Atlas via `mongoose` (with native 7-day TTL index) |
| **Scheduler** | `node-cron`, `p-limit` |
| **Security** | `helmet`, `bcryptjs`, `jsonwebtoken`, custom SSRF DNS validator |
| **Email** | `nodemailer` |
| **Frontend** | React 19, Vite, Tailwind CSS v4, Lucide Icons |
| **Theme** | Light / Dark modes (default: Light, persistent) |
| **Visualization** | `recharts` |

---

## 📁 Project Structure

```
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # Navbar, SleepnotLogo, SiteCard, VerificationModal, Charts
│   │   ├── context/            # AuthContext, ThemeContext
│   │   ├── pages/              # Landing, Login, Signup, Dashboard, SiteFormModal
│   │   └── services/           # API client
│   └── vite.config.js          # Vite config with Tailwind & /api proxy
├── server/                     # Node.js + Express backend
│   ├── src/
│   │   ├── config/             # Environment configuration
│   │   ├── db/                 # Mongoose connection & lifecycle events
│   │   ├── models/             # User, Site, Ping (with 7-day TTL index)
│   │   ├── middleware/         # Auth, validation, rate limiting, error handler
│   │   ├── routes/             # Auth & Sites routes
│   │   ├── services/           # Ping engine, Scheduler, Self-ping, SSRF shield, Nodemailer
│   │   ├── app.js              # Express app setup, /api/health & static client hosting
│   │   └── index.js            # Entry point & cron bootstrapper
│   └── test/                   # Automated integration test suites (mongodb-memory-server)
├── .env.example                # Sample environment variables
└── README.md
```

---

## ⚙️ Environment Variables

> [!WARNING]
> ### 🗄️ Database Persistence & Ephemeral Cloud Hosting Notice
> - **Production (MongoDB Atlas)**: Sleepnot connects to cloud-hosted MongoDB Atlas via `MONGODB_URI`. Because data is stored in the cloud, all registered users, sites, and telemetry survive ephemeral container restarts, spin-down sleep cycles, and platform redeployments (e.g., Render, Railway, Koyeb, Fly.io).
> - **Native 7-Day TTL Expiration**: Ping logs use MongoDB's native TTL index (`expires: '7d'`), auto-purging entries older than 7 days without manual database maintenance.
> - **Ephemeral Storage Warning (SQLite Legacy)**: On containerized cloud platforms (such as Render or Heroku free tier), local disk files are ephemeral and get wiped whenever a container restarts or deploys. Sleepnot uses MongoDB Atlas specifically to eliminate data loss. If running any file-based database, a persistent volume mount is required.

Create a `.env` file in `/server/.env` based on `.env.example`:

| Variable | Description | Example / Default |
|---|---|---|
| `PORT` | Backend HTTP listening port | `5000` |
| `NODE_ENV` | Application environment (`development` / `production`) | `production` |
| `APP_URL` | Public application URL (used for self-ping keep-alive & CORS) | `https://sleepnot.onrender.com` |
| `JWT_SECRET` | Secret key for signing authentication JWTs | Min 32 character random string |
| `MONGODB_URI` | MongoDB connection URI (Atlas or local) | `mongodb+srv://user:pass@cluster.mongodb.net/sleepnot?retryWrites=true&w=majority` |
| `SMTP_HOST` | Hostname of SMTP server (optional) | `smtp.gmail.com` |
| `SMTP_PORT` | Port of SMTP server | `587` |
| `SMTP_USER` | SMTP username / email address | `alerts@example.com` |
| `SMTP_PASS` | SMTP application password | `your-password` |
| `SMTP_FROM` | Sender header for outgoing alerts | `"Sleepnot Alerts <no-reply@sleepnot.app>"` |

*Note: If `SMTP_HOST` is omitted, the email service operates in console mock mode, logging alerts to stdout.*

---

## 🏁 Local Development Setup

### 1. Clone & Install Dependencies

```bash
# Clone repository
git clone https://github.com/Dipeshgkp/Sleepnot.git
cd Sleepnot

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Configure Environment

Copy `.env.example` to `server/.env`:
```bash
cp .env.example server/.env
```
Provide your MongoDB connection string in `server/.env`:
```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/sleepnot?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_super_secret_jwt_random_string_min_32_chars
APP_URL=http://localhost:5173
PORT=5000
```

### 3. Build & Run

**Option A — Unified Single-Port Mode (Recommended):**
```bash
# Build the React frontend
cd client && npm run build

# Start the Node.js server (serves both API & Frontend on port 5000)
cd ../server && npm start
```
Now visit `http://localhost:5000`.

**Option B — Independent Hot-Reloading Development Mode:**
```bash
# Terminal 1: Backend
cd server && npm start

# Terminal 2: Frontend with hot module replacement
cd client && npm run dev
```
Now visit Vite dev server at `http://localhost:5173`.

---

## 🧪 Running Integration Tests

Sleepnot includes automated end-to-end integration tests that run against an isolated in-memory MongoDB server (`mongodb-memory-server`):

```bash
cd server
npm test
```

Or run individual phase tests:
```bash
# Phase 1: Mongoose Models & TTL Index Verification
node server/test/phase1.test.js

# Phase 2: Authentication & JWT Cookies
node server/test/phase2.test.js

# Phase 3: SSRF Shield & Sites API (Limit, Toggle, Ownership)
node server/test/phase3.test.js

# Phase 4 & 5: Live Pings, Active Hours, Alerts, 7-Day Cleanup & 10-Min Self-Ping
node server/test/phase4_5.test.js

# Phase 6: Comprehensive Security Audit & Penetration Suite
node server/test/security.test.js
```

---

## ☁️ Deploying to Render (Free Tier)

You can easily deploy Sleepnot as a Web Service on [Render](https://render.com) using its free tier. Sleepnot's built-in self-ping keep-alive will automatically keep your Render instance awake!

### Step 1: Create a MongoDB Atlas Database
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a free M0 cluster.
2. Under **Network Access**, add `0.0.0.0/0` (allow access from anywhere).
3. Under **Database Access**, create a database user and password.
4. Click **Connect** > **Drivers** > copy your connection string (`mongodb+srv://...`).

### Step 2: Deploy on Render
1. Connect your GitHub repository (`https://github.com/Dipeshgkp/Sleepnot`) to Render as a **Web Service**.
2. Configure settings:
   - **Environment**: `Node`
   - **Region**: Choose the closest region (e.g., Oregon, Frankfurt, Singapore)
   - **Branch**: `main`
   - **Build Command**:
     ```bash
     cd client && npm install && npm run build && cd ../server && npm install
     ```
   - **Start Command**:
     ```bash
     cd server && npm start
     ```
3. Set the following **Environment Variables** in the Render dashboard:
   - `NODE_ENV`: `production`
   - `PORT`: `10000` (Render's default)
   - `MONGODB_URI`: your MongoDB Atlas connection string
   - `JWT_SECRET`: a secure 32+ character random secret
   - `APP_URL`: your Render service URL (e.g., `https://sleepnot.onrender.com`) — *this activates the 10-minute self-ping keep-alive!*
   - *(Optional)* `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` for email alerts.

4. Click **Deploy Web Service**. Once the build finishes, your Sleepnot instance is live and keeps itself awake 24/7!

---

## ⚖️ Ethics & Good Citizen Practices

- **Only monitor your own apps**: Always verify ownership using the `/sleepnot-verify` token.
- **Set realistic intervals**: Pinging every 10 or 14 minutes is sufficient to keep standard Render/Koyeb web containers awake.
- **Use active hours**: If your app is a student portfolio, set active hours between 08:00 and 22:00 so hosting providers can conserve server energy overnight.

---

## 📄 License
MIT © Sleepnot Contributors
