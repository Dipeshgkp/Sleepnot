import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Clock, Bell, Activity, Info, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SleepnotLogo from '../components/SleepnotLogo';
import Container from '../components/ui/Container';
import Button from '../components/ui/Button';
import StatusDot from '../components/ui/StatusDot';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col selection:bg-[var(--accent)] selection:text-white transition-colors duration-150">
      
      {/* Hero Section */}
      <section className="pt-16 pb-20 md:pt-24 md:pb-28 border-b border-[var(--border)]">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Column: Value Prop */}
            <div className="lg:col-span-7 flex flex-col items-start text-left">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-muted)] mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span>Free-tier keep-alive monitor</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-[var(--text)] mb-5 leading-[1.1]">
                Stop your free-tier apps from falling asleep.
              </h1>

              <p className="text-base sm:text-lg text-[var(--text-muted)] mb-8 leading-relaxed max-w-xl">
                Sleepnot pings your Render, Koyeb or Railway app on a schedule, so the first visitor never waits through a cold start.
              </p>

              <div className="flex flex-wrap items-center gap-3 mb-4">
                <Link to={user ? '/dashboard' : '/signup'}>
                  <Button variant="primary" size="md">
                    <span>{user ? 'Go to dashboard' : 'Start for free'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                {!user && (
                  <Link to="/login">
                    <Button variant="ghost" size="md">
                      Log in
                    </Button>
                  </Link>
                )}
              </div>

              <p className="text-xs text-[var(--text-muted)]">
                Free &middot; 5 sites &middot; No credit card required
              </p>

              {/* Supported Platforms */}
              <div className="mt-10 pt-6 border-t border-[var(--border)] w-full">
                <p className="text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="text-[var(--text)] font-medium">Works with:</span>
                  <span>Render</span>
                  <span>&middot;</span>
                  <span>Koyeb</span>
                  <span>&middot;</span>
                  <span>Railway</span>
                  <span>&middot;</span>
                  <span>Fly.io</span>
                  <span>&middot;</span>
                  <span>Glitch</span>
                </p>
              </div>
            </div>

            {/* Right Column: Realistic Dashboard Preview Mock */}
            <div className="lg:col-span-5 w-full">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm text-left">
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text)]">portfolio-api</h3>
                    <p className="text-xs font-mono text-[var(--text-muted)] truncate max-w-[220px]">
                      https://api.myproject.render.com
                    </p>
                  </div>
                  <StatusDot status="up" label="Operational" />
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-3 gap-3 py-4 border-b border-[var(--border)] text-xs">
                  <div>
                    <p className="text-[var(--text-muted)]">Interval</p>
                    <p className="font-medium text-[var(--text)] mt-0.5">Every 14m</p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Response</p>
                    <p className="font-medium text-[var(--text)] mt-0.5">148 ms</p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">24h Uptime</p>
                    <p className="font-medium text-[var(--text)] mt-0.5">100%</p>
                  </div>
                </div>

                {/* Latency mini chart */}
                <div className="pt-4">
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] mb-2">
                    <span>Recent response time</span>
                    <span className="font-mono">avg 142ms</span>
                  </div>
                  <div className="h-16 w-full flex items-end gap-1.5 pt-2">
                    {[140, 155, 138, 162, 145, 141, 150, 139, 144, 148, 152, 142, 138, 145].map((ms, i) => (
                      <div key={i} className="flex-1 flex flex-col justify-end items-center h-full">
                        <div
                          className="w-full rounded-sm bg-emerald-500/20 hover:bg-emerald-500/40 transition-colors"
                          style={{ height: `${Math.max(20, ((ms - 120) / 60) * 100)}%` }}
                          title={`${ms} ms`}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer status line */}
                <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span>Last pinged 2m ago</span>
                  <span className="text-emerald-500 font-medium">HTTP 200 OK</span>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 3-Step "How It Works" Section */}
      <section className="py-20 border-b border-[var(--border)]">
        <Container>
          <div className="max-w-2xl mb-12 text-left">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--text)] mb-3">
              How it works
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-muted)]">
              Set up automated keep-alive pings for your application in under two minutes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Step 1 */}
            <div className="flex flex-col text-left">
              <div className="w-8 h-8 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] font-medium flex items-center justify-center text-xs mb-4">
                1
              </div>
              <h3 className="text-base font-semibold text-[var(--text)] mb-2">Add your app URL</h3>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                Provide your live service URL. Choose a ping interval of 5, 10, or 14 minutes, and optionally schedule active hours.
              </p>
            </div>

            {/* Step 2 */}
            <div className="flex flex-col text-left">
              <div className="w-8 h-8 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] font-medium flex items-center justify-center text-xs mb-4">
                2
              </div>
              <h3 className="text-base font-semibold text-[var(--text)] mb-2">Verify ownership</h3>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                Add a lightweight <code className="px-1.5 py-0.5 rounded bg-[var(--surface)] border border-[var(--border)] font-mono text-xs">/sleepnot-verify</code> endpoint returning your token so only real owners can ping their apps.
              </p>
            </div>

            {/* Step 3 */}
            <div className="flex flex-col text-left">
              <div className="w-8 h-8 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] font-medium flex items-center justify-center text-xs mb-4">
                3
              </div>
              <h3 className="text-base font-semibold text-[var(--text)] mb-2">Stay warm and informed</h3>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                Sleepnot pings your app right before sleep timeouts. If your service fails 3 times consecutively, you receive an email alert.
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* Built to be safe and quiet (2x2 grid with thin dividers) */}
      <section className="py-20 border-b border-[var(--border)]">
        <Container>
          <div className="max-w-2xl mb-12 text-left">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--text)] mb-3">
              Built to be safe and quiet
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-muted)]">
              Carefully designed to protect both your application and hosting quota.
            </p>
          </div>

          <div className="border border-[var(--border)] rounded-xl bg-[var(--surface)] overflow-hidden grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border)] text-left">
            <div className="p-6 md:p-8 flex flex-col justify-between">
              <div>
                <ShieldCheck className="w-5 h-5 text-[var(--text-muted)] mb-4" strokeWidth={1.75} />
                <h3 className="text-base font-semibold text-[var(--text)] mb-2">SSRF & abuse shield</h3>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                  Socket-layer validation blocks private subnets, cloud metadata, loopback interfaces, and DNS rebinding attacks.
                </p>
              </div>
            </div>

            <div className="p-6 md:p-8 flex flex-col justify-between">
              <div>
                <Clock className="w-5 h-5 text-[var(--text-muted)] mb-4" strokeWidth={1.75} />
                <h3 className="text-base font-semibold text-[var(--text)] mb-2">Respectful active hours</h3>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                  Set daily active hours (e.g., 9 AM to 10 PM) so pings stop while you sleep, conserving your monthly free runtime.
                </p>
              </div>
            </div>

            <div className="p-6 md:p-8 flex flex-col justify-between border-t border-[var(--border)]">
              <div>
                <Bell className="w-5 h-5 text-[var(--text-muted)] mb-4" strokeWidth={1.75} />
                <h3 className="text-base font-semibold text-[var(--text)] mb-2">Deduplicated email alerts</h3>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                  Alerts only trigger after 3 consecutive ping failures, preventing noisy false alarms. A recovery email is sent when back up.
                </p>
              </div>
            </div>

            <div className="p-6 md:p-8 flex flex-col justify-between border-t border-[var(--border)]">
              <div>
                <Activity className="w-5 h-5 text-[var(--text-muted)] mb-4" strokeWidth={1.75} />
                <h3 className="text-base font-semibold text-[var(--text)] mb-2">Latency telemetry</h3>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                  Track response times, historical latency trends, and 24-hour uptime metrics directly from your dashboard.
                </p>
              </div>
            </div>
          </div>

          {/* Platform policy note */}
          <div className="mt-8 p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-left flex items-start gap-3">
            <Info className="w-4 h-4 text-[var(--text-muted)] mt-0.5 shrink-0" strokeWidth={1.75} />
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              <strong className="text-[var(--text)] font-medium">Hosting policy note:</strong> Sleepnot is designed for portfolios, student demos, and hackathon projects. Always respect your hosting provider's fair-use policies and terms of service.
            </p>
          </div>
        </Container>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-10 text-xs text-[var(--text-muted)]">
        <Container>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <SleepnotLogo height={22} />
              <span className="text-[var(--border)] hidden sm:inline">&middot;</span>
              <span className="hidden sm:inline">Keep-alive automation for free-tier apps</span>
            </div>
            <div className="flex items-center gap-6">
              <a
                href="https://github.com/Dipeshgkp/Sleepnot"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[var(--text)] transition-colors"
              >
                GitHub
              </a>
              <span className="text-[var(--border)]">&middot;</span>
              <span>Open source under MIT</span>
            </div>
          </div>
        </Container>
      </footer>
    </div>
  );
}
