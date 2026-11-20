import React from 'react';
import { Link } from 'react-router-dom';
import { Zap, ShieldCheck, Clock, Bell, AlertTriangle, ArrowRight, Server } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SleepnotLogo from '../components/SleepnotLogo';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col selection:bg-emerald-500 selection:text-white transition-colors duration-150">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-20 md:pt-32 md:pb-32 border-b border-slate-200 dark:border-slate-900">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(16,185,129,0.12),rgba(255,255,255,0))] dark:bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(16,185,129,0.18),rgba(255,255,255,0))]" />
        
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative text-center">
          <div className="flex justify-center mb-6">
            <SleepnotLogo height={52} className="hover:scale-105 transition-transform" />
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-semibold mb-6 shadow-sm">
            <Zap className="w-3.5 h-3.5" /> Built for students & indie hackers
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-6 leading-[1.15]">
            Keep your free-tier apps{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-400 dark:from-emerald-400 dark:via-teal-300 dark:to-emerald-200">
              awake & responsive
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-600 dark:text-slate-400 mb-10 leading-relaxed">
            Eliminate frustrating 50-second cold starts when showcasing your portfolio, capstone projects, or demos on Render, Koyeb, or Railway. Sleepnot pings them on schedule so they stay warm.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to={user ? '/dashboard' : '/signup'}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-xl shadow-emerald-600/25 transition group"
            >
              <span>{user ? 'Go to Dashboard' : 'Start Pinging for Free'}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            {!user && (
              <Link
                to="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium border border-slate-200 dark:border-slate-800 shadow-sm transition"
              >
                Log In
              </Link>
            )}
          </div>

          {/* Supported Platforms ticker */}
          <div className="mt-14 pt-8 border-t border-slate-200 dark:border-slate-900 text-xs text-slate-500 flex flex-wrap items-center justify-center gap-6">
            <span className="font-medium tracking-wider">WORKS SEAMLESSLY WITH:</span>
            <span className="text-slate-700 dark:text-slate-400 font-semibold">Render</span>
            <span className="text-slate-700 dark:text-slate-400 font-semibold">Koyeb</span>
            <span className="text-slate-700 dark:text-slate-400 font-semibold">Railway</span>
            <span className="text-slate-700 dark:text-slate-400 font-semibold">Fly.io</span>
            <span className="text-slate-700 dark:text-slate-400 font-semibold">Glitch</span>
          </div>
        </div>
      </section>

      {/* Honest Platform Disclaimer Section */}
      <section className="py-12 bg-amber-50/60 dark:bg-amber-500/[0.03] border-b border-amber-200 dark:border-amber-500/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-6 rounded-2xl bg-amber-50/90 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-500/20 flex flex-col sm:flex-row items-start gap-4 shadow-sm dark:shadow-none">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="text-sm leading-relaxed">
              <h4 className="font-semibold text-amber-900 dark:text-amber-300 text-base mb-1">
                An Honest Note on Free-Tier Policies
              </h4>
              <p className="text-slate-700 dark:text-slate-300">
                Some platforms (such as Render or Koyeb) discourage 24/7 keep-alive bots on free tiers to conserve server resources and encourage paid upgrades.
              </p>
              <p className="text-slate-600 dark:text-slate-400 mt-2 text-xs">
                To be a good netizen, <strong>Sleepnot gives you full control</strong>: schedule pings only during daytime demo hours (so your app can rest at night), select conservative 14-minute intervals, and restrict monitoring to your own verified domains. Always review your hosting provider’s acceptable use policy!
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step "How It Works" Section */}
      <section className="py-20 md:py-28 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">How It Works in 3 Simple Steps</h2>
          <p className="text-slate-600 dark:text-slate-400 max-w-xl mx-auto text-sm sm:text-base">
            Set up automatic keep-alive monitoring for your deployed web applications in less than 2 minutes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Step 1 */}
          <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 relative group hover:border-slate-300 dark:hover:border-slate-700 shadow-sm dark:shadow-none transition">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-600/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold flex items-center justify-center mb-5 text-base">
              1
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Add Your App URL</h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
              Enter your live service URL. Choose a ping interval of 5, 10, or 14 minutes, and optionally specify your active daily hours (e.g., 9 AM to 10 PM).
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 relative group hover:border-slate-300 dark:hover:border-slate-700 shadow-sm dark:shadow-none transition">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-600/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold flex items-center justify-center mb-5 text-base">
              2
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Verify Ownership</h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
              Add a lightweight <code>/sleepnot-verify</code> endpoint returning your secret token. This guarantees only genuine project owners can trigger pings.
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 relative group hover:border-slate-300 dark:hover:border-slate-700 shadow-sm dark:shadow-none transition">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-600/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold flex items-center justify-center mb-5 text-base">
              3
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Stay Warm & Informed</h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
              Our automated engine pings your site right before sleep timeouts. If your backend crashes (3 fails), you receive an immediate email alert!
            </p>
          </div>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="py-16 bg-slate-100/70 dark:bg-slate-900/40 border-t border-slate-200 dark:border-slate-900">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-none">
              <ShieldCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mb-3" />
              <h4 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">SSRF & Abuse Shield</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Full protection blocking internal IPs, cloud metadata, and loopback exploits.
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-none">
              <Clock className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mb-3" />
              <h4 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">Configurable Schedules</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Set intervals of 5, 10, or 14 minutes with custom active hours per site.
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-none">
              <Bell className="w-6 h-6 text-amber-600 dark:text-amber-400 mb-3" />
              <h4 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">Email Alerting</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Instant email notification on 3 consecutive failures, with automatic recovery notices.
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-none">
              <Server className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mb-3" />
              <h4 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">Latency Telemetry</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Interactive response-time charts and 24-hour uptime metrics on your dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Footer */}
      <footer className="mt-auto py-12 border-t border-slate-200 dark:border-slate-900 text-center text-xs text-slate-600 dark:text-slate-500">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <SleepnotLogo height={28} />
            <span className="hidden sm:inline">— Keep-Alive Automation for Student Apps</span>
          </div>
          <div>
            Built with care for developers everywhere.
          </div>
        </div>
      </footer>
    </div>
  );
}
