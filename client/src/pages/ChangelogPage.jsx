import React from 'react';
import Container from '../components/Container';
import MetaTags from '../components/MetaTags';
import { Sparkles, Calendar, Tag } from 'lucide-react';

const CHANGELOG_ITEMS = [
  {
    version: 'v1.4.0',
    date: 'November 20, 2026',
    title: 'Trust, Transparency & Comprehensive Privacy Controls',
    changes: [
      'Added self-service data export (JSON download) and permanent account deletion under Settings in alignment with India DPDP Act 2023 and GDPR.',
      'Introduced public domain opt-out blocklist portal at /abuse with instant exclusion for webmasters.',
      'Added on-site contact messaging system with bot honeypot protection at /contact.',
      'Implemented real-time public system status page at /status.',
      'Updated keep-alive User-Agent to include transparent abuse/opt-out documentation link.',
      'Enforced explicit Terms of Service and Privacy Policy acceptance on registration.',
    ],
  },
  {
    version: 'v1.3.0',
    date: 'November 18, 2026',
    title: 'Active Security Hardening & Concurrency Locks',
    changes: [
      'Implemented socket-level DNS rebinding interception intercepting resolved IPs before TCP connections.',
      'Added recursive open-redirect SSRF hop validation against private subnets, localhost, and cloud metadata.',
      'Introduced response-stream abort caps (64 KB) to protect server memory from large payloads.',
      'Added in-memory mutex concurrency lock per user to eliminate quota bypass race conditions.',
      'Blocked manual ping triggers on unverified sites to prevent unauthorized traffic amplification.',
    ],
  },
  {
    version: 'v1.2.0',
    date: 'November 15, 2026',
    title: 'Modern 7XL Developer Dashboard & Custom Active Hours',
    changes: [
      'Upgraded dashboard to full-bleed max-w-7xl responsive layout matching modern developer tooling.',
      'Added 4-column KPI strip: Active Monitors, System Status, Avg Response Time, and 24h Global Uptime.',
      'Introduced Custom Active Hours (e.g., 09:00 to 22:00) so services can sleep overnight and conserve host quotas.',
      'Added deduplicated email alerts dispatched on 3 consecutive ping failures with automatic recovery notifications.',
    ],
  },
  {
    version: 'v1.1.0',
    date: 'November 10, 2026',
    title: 'MongoDB Cloud Migration & 7-Day TTL Telemetry Pruning',
    changes: [
      'Migrated database persistence from ephemeral disk SQLite to MongoDB Atlas with Mongoose.',
      'Added native 7-day TTL expiration index on ping records for automated zero-maintenance database pruning.',
      'Integrated self-ping keep-alive task running every 10 minutes to prevent Render instances from idling.',
    ],
  },
  {
    version: 'v1.0.0',
    date: 'November 01, 2026',
    title: 'Initial Sleepnot Release',
    changes: [
      'Core automated keep-alive engine scheduled with node-cron and p-limit concurrency batching.',
      'Cryptographic ownership verification via GET /sleepnot-verify.',
      'Full-stack authentication with bcrypt password hashing and httpOnly JWT session cookies.',
      'Interactive response latency charts powered by Recharts.',
    ],
  },
];

export default function ChangelogPage() {
  return (
    <div className="py-12 md:py-20 min-h-[calc(100vh-64px)]">
      <MetaTags
        title="Changelog"
        description="Public product updates, releases, security enhancements, and improvements to the Sleepnot keep-alive monitoring platform."
        canonicalPath="/changelog"
      />
      <Container size="5xl">
        <div className="space-y-12">
          {/* Header */}
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 mb-4">
              <Sparkles className="w-3.5 h-3.5" /> Product Updates
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
              Sleepnot Changelog
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              A transparent log of all product improvements, security updates, and infrastructure changes made to the platform.
            </p>
          </div>

          {/* Timeline */}
          <div className="space-y-10 border-l border-slate-200 dark:border-slate-800 ml-4 sm:ml-6 pl-6 sm:pl-8">
            {CHANGELOG_ITEMS.map((release) => (
              <div key={release.version} className="relative space-y-3">
                {/* Dot */}
                <div className="w-3.5 h-3.5 rounded-full bg-emerald-500 border-4 border-white dark:border-slate-950 absolute -left-[31px] sm:-left-[39px] top-1.5" />

                <div className="flex flex-wrap items-center gap-3">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                    {release.version}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium">
                    <Calendar className="w-3.5 h-3.5" />
                    {release.date}
                  </span>
                </div>

                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  {release.title}
                </h2>

                <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-5">
                  {release.changes.map((change, idx) => (
                    <li key={idx}>{change}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </div>
  );
}
