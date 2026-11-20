# ⚡ Sleepnot — Free-Tier Website Keep-Alive & Monitoring Engine

> **Sleepnot** is a full-stack, production-ready web application engineered to keep students' and indie developers' free-tier cloud deployments (Render, Koyeb, Railway, Fly.io) from sleeping by pinging them automatically on configurable intervals.

---

> [!WARNING]
> ### ⚠️ Critical Deployment Notice
> **Sleepnot ITSELF must NOT be hosted on a sleeping free-tier host (e.g., Render Free Tier or Koyeb Free Instance).**
> If the monitoring engine sleeps, it cannot ping your apps! Deploy Sleepnot on an **always-on VPS** such as **Oracle Cloud Free Tier (Always Free Compute)**, **Hetzner Cloud (€3.50/mo)**, **DigitalOcean**, or **AWS EC2 (Free Tier)**.

---

## 🚀 Features

- **Automated Keep-Alive Pings**: Periodic HTTP GET requests executed via `node-cron` with a 30s timeout and redirect following (up to 3 hops). Custom User-Agent: `Sleepnot/1.0`.
- **Abuse & SSRF Protection**:
  - Resolves target hostnames via DNS.
  - Blocks local loopback (`127.0.0.0/8`, `::1`), private subnets (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), link-local/cloud metadata (`169.254.169.254`, `fe80::/10`), multicast, and broadcast addresses.
  - Limits users to 5 sites maximum.
- **Ownership Verification**:
  - Every added site generates a cryptographic `verify_token` (`sleepnot_...`).
  - The site owner must expose `GET https://theirsite.com/sleepnot-verify` returning the token.
  - Pinging begins only after verification is confirmed.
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
- **Automated Data Pruning**:
  - Daily cleanup cron job at midnight prunes ping history older than 7 days.
- **Modern Security & Auth**:
  - Passwords hashed with `bcryptjs`.
  - JWT tokens stored in `httpOnly` secure cookies.
  - Helmet HTTP security headers, CORS protection, and rate limiting on authentication routes.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Node.js, Express 5 |
| **Database** | SQLite via `better-sqlite3` (WAL mode enabled) |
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
│   │   ├── components/         # Navbar, SiteCard, VerificationModal, Charts
│   │   ├── context/            # AuthContext, ThemeContext
│   │   ├── pages/              # Landing, Login, Signup, Dashboard, SiteFormModal
│   │   └── services/           # API client
│   └── vite.config.js          # Vite config with Tailwind & /api proxy
├── server/                     # Node.js + Express backend
│   ├── src/
│   │   ├── config/             # Environment configuration
│   │   ├── db/                 # SQLite schema & better-sqlite3 connection
│   │   ├── middleware/         # Auth, validation, rate limiting, error handler
│   │   ├── routes/             # Auth & Sites routes
│   │   ├── services/           # Ping engine, Scheduler, SSRF shield, Nodemailer
│   │   ├── app.js              # Express app setup & static client hosting
│   │   └── index.js            # Entry point & cron bootstrapper
│   └── test/                   # Automated end-to-end integration test suites
├── .env.example                # Sample environment variables
└── README.md
```

---

## ⚙️ Environment Variables

Create a `.env` file in `/server/.env` based on `.env.example`:

| Variable | Description | Example / Default |
|---|---|---|
| `PORT` | Backend HTTP listening port | `5000` |
| `NODE_ENV` | Application environment (`development` / `production`) | `production` |
| `APP_URL` | Frontend client origin (for CORS) | `http://localhost:5173` |
| `JWT_SECRET` | Secret key for signing authentication JWTs | Min 32 character random string |
| `DB_PATH` | File path to the SQLite database file | `./data/sleepnot.sqlite` |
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

### 3. Build & Run

**Option A — Unified Single-Port Mode (Recommended):**
```bash
# Build the React frontend
cd client && npm run build

# Start the Node.js server (serves both API & Frontend on port 5000)
cd ../server && node src/index.js
```
Now visit `http://localhost:5000`.

**Option B — Independent Hot-Reloading Development Mode:**
```bash
# Terminal 1: Backend
cd server && node src/index.js

# Terminal 2: Frontend with hot module replacement
cd client && npm run dev
```
Now visit Vite dev server at `http://localhost:5173`.

---

## 🧪 Running Integration Tests

Sleepnot includes automated end-to-end integration tests:

```bash
# Run Phase 1 Database & Table Verifier
node server/test/phase1.test.js

# Run Phase 2 Authentication & JWT Cookie Test
node server/test/phase2.test.js

# Run Phase 3 SSRF Shield & Sites API Test
node server/test/phase3.test.js

# Run Phase 4 & 5 Ping Engine, Scheduler, Alerts & 7-Day Retention Test
node server/test/phase4_5.test.js
```

---

## 🌐 Production VPS Deployment (Oracle Cloud / Hetzner)

Deploy Sleepnot to an always-on Linux VPS (Ubuntu 22.04 or 24.04 LTS).

### Step 1: Provision & Install Prerequisites

SSH into your server:
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git nginx

# Install Node.js 22 LTS
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2 Process Manager
sudo npm install -g pm2
```

### Step 2: Clone and Build Project

```bash
cd /var/www
sudo git clone https://github.com/Dipeshgkp/Sleepnot.git sleepnot
cd sleepnot

# Install dependencies and build client
cd client
npm install
npm run build

cd ../server
npm install --production
```

### Step 3: Configure Environment File

```bash
cp .env.example /var/www/sleepnot/server/.env
nano /var/www/sleepnot/server/.env
```
Ensure you set:
- `NODE_ENV=production`
- `PORT=5000`
- `JWT_SECRET=<strong-random-key>`
- `DB_PATH=/var/www/sleepnot/server/data/sleepnot.sqlite`
- `SMTP_*` credentials if email notifications are desired.

### Step 4: Start Sleepnot with PM2

```bash
cd /var/www/sleepnot/server
pm2 start src/index.js --name "sleepnot"
pm2 save
pm2 startup
```

### Step 5: Configure Nginx as Reverse Proxy

Create `/etc/nginx/sites-available/sleepnot`:
```nginx
server {
    server_name sleepnot.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable site and reload Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/sleepnot /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### Step 6: Install Free SSL Certificate (Certbot)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d sleepnot.yourdomain.com
```

Your Sleepnot instance is now live 24/7 with automatic restarts, TLS encryption, and reliable ping execution!

---

## ⚖️ Ethics & Good Citizen Practices

- **Only monitor your own apps**: Always verify ownership using the `/sleepnot-verify` token.
- **Set realistic intervals**: Pinging every 10 or 14 minutes is sufficient to keep standard Render/Koyeb web containers awake.
- **Use active hours**: If your app is a student portfolio, set active hours between 08:00 and 22:00 so hosting providers can conserve server energy overnight.

---

## 📄 License
MIT © Sleepnot Contributors
