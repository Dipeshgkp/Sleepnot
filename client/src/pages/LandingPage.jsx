import React from 'react';
import { Link } from 'react-router-dom';
import { Zap, ShieldCheck, Clock, Bell, ArrowRight, Server, CheckCircle2, Play } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import MetaTags from '../components/MetaTags';
import HowItWorksExample from '../components/HowItWorksExample';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen text-slate-900 dark:text-slate-100 flex flex-col selection:bg-emerald-500 selection:text-white transition-colors duration-150">
      <MetaTags />
      
      {/* Hero Section (Wide Full-Bleed 7XL Container) */}
      <section className="relative overflow-hidden pt-16 pb-20 md:pt-28 md:pb-28 border-b border-[#DCEBE2] dark:border-slate-800">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(16,185,129,0.08),rgba(255,255,255,0))] dark:bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(16,185,129,0.18),rgba(255,255,255,0))]" />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-semibold mb-6 shadow-sm">
            <Zap className="w-3.5 h-3.5" /> Built for developers, students & indie hackers
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-6 leading-[1.1] max-w-5xl mx-auto">
            Keep your free-tier apps{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-400 dark:from-emerald-400 dark:via-teal-300 dark:to-emerald-200">
              awake & responsive
            </span>
          </h1>

          <p className="max-w-3xl mx-auto text-base sm:text-lg text-slate-600 dark:text-slate-400 mb-10 leading-relaxed">
            Eliminate frustrating 50-second cold starts when showcasing your portfolio, capstone projects, or demos on Render, Koyeb, or Railway. Sleepnot pings them on schedule so they stay instant.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to={user ? '/dashboard' : '/signup'}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-sm shadow-emerald-600/25 transition group cursor-pointer"
            >
              <span>{user ? 'Go to Dashboard' : 'Start Pinging for Free'}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            {!user && (
              <Link
                to="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-[#EAF5EE] dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium border border-[#CFE3D6] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,60,35,0.05)] transition cursor-pointer"
              >
                Log In
              </Link>
            )}
          </div>

          {/* Supported Platforms ticker */}
          <div className="mt-16 pt-8 border-t border-[#DCEBE2] dark:border-slate-800/80 text-xs text-slate-500 flex flex-wrap items-center justify-center gap-6 sm:gap-8">
            <span className="font-semibold uppercase tracking-wider text-[11px] text-slate-400 dark:text-slate-500">WORKS SEAMLESSLY WITH:</span>
            <span className="text-slate-700 dark:text-slate-300 font-semibold text-sm">Render</span>
            <span className="text-slate-700 dark:text-slate-300 font-semibold text-sm">Koyeb</span>
            <span className="text-slate-700 dark:text-slate-300 font-semibold text-sm">Railway</span>
            <span className="text-slate-700 dark:text-slate-300 font-semibold text-sm">Fly.io</span>
            <span className="text-slate-700 dark:text-slate-300 font-semibold text-sm">Glitch</span>
          </div>
        </div>
      </section>

      {/* 3-Step "How It Works" Section (Wide 7XL Grid) */}
      <section className="py-20 md:py-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 mb-3 border border-[#DCEBE2] dark:border-slate-700 shadow-sm">
            Simple 3-Minute Setup
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
            How It Works in 3 Simple Steps
          </h2>
          <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            Set up automatic keep-alive monitoring for your deployed web applications in less than 2 minutes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Step 1 */}
          <div className="bg-white dark:bg-slate-900/60 border border-[#DCEBE2] dark:border-slate-800 rounded-2xl p-8 relative group hover:border-emerald-300 dark:hover:border-slate-700 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none transition flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-600/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold flex items-center justify-center mb-6 text-lg">
                1
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Add Your App URL</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                Paste your live Render, Koyeb, or Railway URL and choose how often you want it pinged (5, 10, or 14 mins).
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[#DCEBE2] dark:border-slate-800/60 text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> 5 free monitor slots included
            </div>
          </div>

          {/* Step 2 */}
          <div className="bg-white dark:bg-slate-900/60 border border-[#DCEBE2] dark:border-slate-800 rounded-2xl p-8 relative group hover:border-emerald-300 dark:hover:border-slate-700 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none transition flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-600/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold flex items-center justify-center mb-6 text-lg">
                2
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Instant Auto-Activation</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                Zero code needed! Sleepnot automatically tests your live app in seconds and activates keep-alive monitoring on the spot.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[#DCEBE2] dark:border-slate-800/60 text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> No code or config required
            </div>
          </div>

          {/* Step 3 */}
          <div className="bg-white dark:bg-slate-900/60 border border-[#DCEBE2] dark:border-slate-800 rounded-2xl p-8 relative group hover:border-emerald-300 dark:hover:border-slate-700 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none transition flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-600/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold flex items-center justify-center mb-6 text-lg">
                3
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Stay Warm & Responsive</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                Automated keep-alive pings keep containers warm 24/7 so visitors and recruiters experience instant loads, with email alerts if down.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[#DCEBE2] dark:border-slate-800/60 text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> 24/7 keep-alive • Email downtime alerts
            </div>
          </div>
        </div>

        {/* Live Product Demonstration Video Showcase */}
        <div className="mt-16 bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-[0_4px_20px_rgba(16,185,129,0.06)] dark:shadow-none">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 uppercase tracking-wider mb-2">
                <Play className="w-3.5 h-3.5 fill-current" /> Live Demo
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Watch Sleepnot in Action (30 Seconds)
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                See how a live Render app is added, auto-activated with zero code, and monitored with instant keep-alive pings.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Zero-code setup demonstration</span>
            </div>
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-[#DCEBE2] dark:border-slate-800 bg-slate-950 shadow-2xl">
            {/* Browser top chrome */}
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                <span className="ml-2 font-mono text-[11px] text-slate-400 hidden sm:inline">
                  https://sleepnot.onrender.com/dashboard
                </span>
              </div>
              <span className="text-[11px] text-emerald-400 font-medium">30s Guided Walkthrough</span>
            </div>

            {/* Video player */}
            <video
              src="/demo_video.mp4"
              controls
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              className="w-full h-auto object-cover max-h-[640px] block"
              aria-label="Sleepnot demonstration walkthrough video"
            >
              Your browser does not support HTML5 video playback.
            </video>
          </div>
        </div>

        {/* Concrete Real-World End-to-End Example Walkthrough */}
        <HowItWorksExample />
      </section>

      {/* Feature Highlights Grid (Wide 7XL Container) */}
      <section className="py-20 bg-white/50 dark:bg-slate-900/40 border-t border-[#DCEBE2] dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2">
              Engineered for Rock-Solid Reliability
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              Everything you need to monitor and maintain your deployed projects effortlessly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none">
              <ShieldCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mb-4" />
              <h4 className="font-bold text-slate-900 dark:text-white text-base mb-1.5">SSRF & Abuse Shield</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Full socket-layer protection blocking internal IPs, cloud metadata, loopback exploits, and DNS rebinding.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none">
              <Clock className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mb-4" />
              <h4 className="font-bold text-slate-900 dark:text-white text-base mb-1.5">Custom Active Hours</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Schedule pings during demo hours (e.g. 9 AM to 10 PM) so providers can rest at night.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none">
              <Bell className="w-6 h-6 text-amber-500 mb-4" />
              <h4 className="font-bold text-slate-900 dark:text-white text-base mb-1.5">Email Alerting</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Instant email notification on 3 consecutive failures, with automatic recovery notices once restored.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none">
              <Server className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mb-4" />
              <h4 className="font-bold text-slate-900 dark:text-white text-base mb-1.5">Latency Telemetry</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Interactive response-time charts, 24-hour uptime metrics, and history logs on your dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Honest "Is This Allowed?" Section */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-3xl p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-8 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F3F9F5] dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-[#DCEBE2] dark:border-slate-700">
              Honest Notice
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Is keep-alive pinging allowed by hosting providers?
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Most free tiers provide a monthly allowance (e.g. Render gives 750 free instance hours per month). Keeping an app awake 24/7 uses ~720–744 hours, leaving zero margin if you run multiple instances. We encourage using our Custom Active Hours feature so your services sleep at night.
            </p>
          </div>
          <Link
            to="/faq"
            className="inline-flex items-center gap-2 px-6 py-3 bg-white hover:bg-[#EAF5EE] dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-[#CFE3D6] dark:border-slate-700 rounded-xl text-xs sm:text-sm font-semibold transition shrink-0 cursor-pointer"
          >
            <span>Read Hosting Policy FAQ</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Closing Call to Action */}
      <section className="py-20 bg-[#EAF5EE] dark:bg-slate-900/80 border-t border-[#DCEBE2] dark:border-slate-800 text-center relative overflow-hidden transition-colors duration-150">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_120%,rgba(16,185,129,0.08),rgba(255,255,255,0))] dark:bg-[radial-gradient(ellipse_80%_80%_at_50%_120%,rgba(16,185,129,0.15),rgba(255,255,255,0))] pointer-events-none" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 relative">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Stop waiting 50 seconds for your apps to wake up
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Free forever for up to 5 sites. Built by developers for developers.
          </p>
          <div className="pt-2">
            <Link
              to={user ? '/dashboard' : '/signup'}
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-sm transition shadow-sm shadow-emerald-600/25 cursor-pointer"
            >
              <span>{user ? 'Go to Dashboard' : 'Get Started Free'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
