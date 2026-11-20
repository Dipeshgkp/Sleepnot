import React from 'react';
import { Link } from 'react-router-dom';
import Container from '../components/Container';
import MetaTags from '../components/MetaTags';
import { Zap, Heart, Server, Shield, CheckCircle2, ArrowRight } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="py-12 md:py-20 min-h-[calc(100vh-64px)]">
      <MetaTags
        title="About Sleepnot"
        description="The mission behind Sleepnot: keeping student and indie developer cloud deployments awake without 50-second cold starts."
        canonicalPath="/about"
      />
      <Container size="5xl">
        <div className="space-y-12">
          {/* Header */}
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 mb-4">
              <Zap className="w-3.5 h-3.5" /> Our Mission
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
              Built to Solve Free-Tier Cold Starts
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
              Sleepnot is an automated keep-alive utility engineered by software developers for students, bootcamp graduates, and indie builders who deploy full-stack projects on cloud free tiers.
            </p>
          </div>

          {/* The Problem & The Solution */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-3 shadow-sm dark:shadow-none">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold">
                ✕
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                The 50-Second Cold Start Problem
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Modern hosting providers (Render, Koyeb, Railway) provide free tiers that spin down web instances after roughly 15 minutes of inactivity. When a hiring manager, hackathon judge, or portfolio visitor opens your deployed demo, they are met with an agonizing 50-second blank loading spinner—or an HTTP 504 timeout—before the container boots up.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-3 shadow-sm dark:shadow-none">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                How Sleepnot Solves It
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Sleepnot acts as a reliable heartbeat. Every 5, 10, or 14 minutes, our lightweight scheduler sends a harmless HTTP GET request to your application, refreshing the host's inactivity timer so your app remains instant, warm, and ready to demonstrate.
              </p>
            </div>
          </div>

          {/* Honest Guarantees & Philosophy */}
          <div className="bg-slate-100/70 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-10 space-y-6">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Our Principles & Realities
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="space-y-2">
                <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
                  100% Free Project
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  We built Sleepnot as a community tool. There are no paid tiers, subscriptions, paywalls, or hidden charges.
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
                  No False Claims
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  We provide no 99.99% enterprise uptime guarantees. It is a best-effort utility provided "as is". If our server restarts, pings pause momentarily.
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
                  Strict Abuse Shield
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Every monitored site requires ownership verification. We protect cloud networks by prohibiting port scanning and SSRF exploits.
                </p>
              </div>
            </div>
          </div>

          {/* Call to action */}
          <div className="p-8 bg-emerald-600 rounded-3xl text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl shadow-emerald-600/20">
            <div className="space-y-1 text-center sm:text-left">
              <h3 className="text-xl font-bold">
                Ready to keep your deployed projects awake?
              </h3>
              <p className="text-xs sm:text-sm text-emerald-100">
                Create a free account in 30 seconds. Up to 5 monitored sites included.
              </p>
            </div>
            <Link
              to="/signup"
              className="px-6 py-3 bg-white hover:bg-slate-100 text-slate-900 font-semibold rounded-xl text-xs sm:text-sm transition shrink-0"
            >
              Start Pinging for Free
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
