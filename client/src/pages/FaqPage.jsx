import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Container from '../components/Container';
import MetaTags from '../components/MetaTags';
import siteConfig from '../config/site';
import { Search, ChevronDown, HelpCircle, ArrowRight, ShieldCheck, AlertTriangle } from 'lucide-react';

const FAQ_DATA = [
  {
    category: 'General & Concepts',
    items: [
      {
        q: 'What is Sleepnot?',
        a: 'Sleepnot is an automated keep-alive monitoring service built for students, indie hackers, and developers. It periodically sends lightweight HTTP GET requests to your deployed web services on configurable intervals (every 5, 10, or 14 minutes) so your free-tier containers stay warm and responsive for portfolio visitors, recruiters, and demo presentations.',
      },
      {
        q: 'Why do free-tier deployed apps go to sleep?',
        a: 'Free cloud hosting providers (such as Render, Koyeb, Railway, and Fly.io) provision container instances with automated inactivity timers. When an application receives no HTTP traffic for approximately 15 minutes, the host spins down or pauses the container to conserve compute resources. When the next visitor arrives, the host must spin up a fresh instance, resulting in a 30 to 60-second "cold start" delay.',
      },
      {
        q: 'What are the account and monitoring limits?',
        a: `Every registered Sleepnot account includes up to ${siteConfig.LIMITS.MAX_SITES} monitored sites. Pings can be scheduled every 5, 10, or 14 minutes. To prevent abuse and respect hosting infrastructure, a 5-minute per-domain rate limit is enforced, and response payloads are capped at 64 KB.`,
      },
      {
        q: 'Which platforms are supported, and which ones do not need Sleepnot?',
        a: 'Sleepnot works with any cloud platform running long-lived containerized servers with inactivity sleep timeouts—such as Render Web Services, Koyeb, Railway, Fly.io, and Glitch. Conversely, purely serverless platforms (such as Vercel, Netlify, Cloudflare Workers, or AWS Lambda) do not maintain persistent web servers and handle traffic per-request with sub-second cold starts, so they do not require keep-alive pings.',
      },
    ],
  },
  {
    category: 'Ping Mechanics & Verification',
    items: [
      {
        q: 'What exactly does a keep-alive ping do?',
        a: `A ping is a standard HTTP GET request with a 30-second timeout that follows up to 3 redirects. It identifies itself transparently with the User-Agent header: "Sleepnot/1.0 (+${siteConfig.SITE_URL}/abuse)". A response with HTTP status code 2xx or 3xx is logged as successful (Up), keeping the hosting provider's activity timer refreshed.`,
      },
      {
        q: 'What do the different site statuses mean?',
        a: '• Up (Green): The site responded with HTTP 200–399 and is warm.\n• Down (Red): The site returned a 4xx/5xx error or timed out after 30 seconds.\n• Unverified (Amber): The site was added but ownership has not yet been verified via /sleepnot-verify.\n• Paused (Slate): Monitoring is manually paused by you; no pings are being dispatched.\n• Pending Ping (Blue): The site was recently added or verified and is awaiting its first scheduled cron cycle.',
      },
      {
        q: 'Why is ownership verification required, and how do I implement /sleepnot-verify?',
        a: 'To prevent malicious actors from using Sleepnot to stress-test or spam websites they do not own, every site must verify ownership before automated pings begin. You must add a simple endpoint to your app at /sleepnot-verify returning your unique token.\n\nExamples:\n• Express.js: app.get("/sleepnot-verify", (req, res) => res.send("sleepnot_your_token"));\n• Next.js App Router (app/sleepnot-verify/route.js): export function GET() { return new Response("sleepnot_your_token"); }\n• FastAPI / Flask: @app.get("/sleepnot-verify") def verify(): return "sleepnot_your_token"',
      },
      {
        q: 'Why does changing a site URL reset its verification?',
        a: 'If you edit the target URL of a monitored site, Sleepnot automatically resets its status to unverified and generates a new verification token. This security measure prevents an account holder from verifying a legitimate URL and then repointing the pinger at an unauthorized target.',
      },
      {
        q: 'What are Custom Active Hours?',
        a: 'Custom Active Hours allow you to define a daily operating window (for example, 09:00 to 22:00 in your local time). Outside this window, Sleepnot pauses pings so your hosting instance can sleep overnight, helping you conserve free monthly instance hours while keeping your app responsive during daytime hours.',
      },
    ],
  },
  {
    category: 'Host Policies & Ethics',
    items: [
      {
        q: "Does keep-alive pinging violate my cloud hosting provider's terms?",
        a: "Honest answer: Keep-alive pinging sits in a nuanced policy area. While sending standard HTTP GET requests is not illegal, some providers discourage artificial keep-alive traffic or restrict running free services 24/7 without paid upgrades. Additionally, most free tiers provide a monthly quota (e.g. Render gives 750 free instance hours/month); running an app 24/7 uses ~720–744 hours, leaving zero margin if you run multiple services. You should always review your provider's current terms and consider setting Active Hours so your app sleeps overnight.",
      },
      {
        q: 'Why are localhost, private IP addresses, and cloud metadata rejected?',
        a: 'Sleepnot implements strict Server-Side Request Forgery (SSRF) and DNS rebinding defenses. Requests to 127.0.0.1, localhost, 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, and cloud metadata (169.254.169.254) are rejected at the socket level to protect internal infrastructure and prevent network reconnaissance exploits.',
      },
      {
        q: 'Someone is pinging my website without my consent. How do I stop it?',
        a: 'Because Sleepnot requires /sleepnot-verify token confirmation, unauthorized users cannot activate automatic pings on domains they do not control. However, if you wish to permanently block your domain from ever being added or pinged by any Sleepnot user, visit our Report Abuse or Opt Out page (/abuse). We maintain a global domain blocklist and honor opt-out requests immediately.',
      },
    ],
  },
  {
    category: 'Email Alerts & Notifications',
    items: [
      {
        q: 'When are downtime email alerts sent?',
        a: 'Sleepnot sends an email alert when a monitored site fails 3 consecutive scheduled keep-alive pings. This 3-consecutive-failure threshold prevents false alarms caused by transient network hiccups. A single deduplicated notification is dispatched, followed by a recovery notification once your service responds normally.',
      },
      {
        q: 'How do I stop or manage email alerts?',
        a: 'You can toggle email notifications on or off at any time in Settings (/settings) under Alert Preferences. Every alert email also contains a direct settings link in its footer.',
      },
      {
        q: 'Why am I not receiving alerts, or what if they land in Spam?',
        a: 'Check your email Spam or Promotions folder and add no-reply@sleepnot.app (or alerts@sleepnot.app) to your contacts or safe sender list. Also verify that you have confirmed ownership of the site, as unverified sites do not trigger live pings or alerts.',
      },
    ],
  },
  {
    category: 'Privacy, Data & Account Controls',
    items: [
      {
        q: 'What data does Sleepnot store?',
        a: 'We store only your email, password hash (bcrypt), monitored site names/URLs, ping interval preferences, and ping telemetry (response time, HTTP status code, timestamp). We never collect personal contact information, phone numbers, or credit cards.',
      },
      {
        q: 'How long are ping telemetry logs kept?',
        a: 'Ping logs are retained for exactly 7 days. Our MongoDB cluster enforces an automated TTL index that purges telemetry records older than 7 days automatically.',
      },
      {
        q: 'How do I export my data or delete my account?',
        a: 'Navigate to Settings (/settings). Under "Data & Privacy", click "Export My Data" to download a complete JSON file containing your account details, sites, and recent telemetry. Under "Danger Zone", enter your password and type DELETE to permanently wipe your user record, sites, and ping history from our database.',
      },
    ],
  },
  {
    category: 'Troubleshooting & Common Issues',
    items: [
      {
        q: 'My site shows "Down (502/504)" in Sleepnot, but opens fine in my browser. Why?',
        a: 'When you open a site in your browser, the browser waits patiently for 50–60 seconds while your free-tier container wakes up. Sleepnot has a 30-second timeout. If your cold start takes longer than 30 seconds, the ping may time out before the container is ready. Once awake, subsequent pings will succeed.',
      },
      {
        q: 'Why is verification failing even though I added /sleepnot-verify?',
        a: 'Common reasons:\n1. Your app has not completed deployment on your host (Render/Koyeb) yet.\n2. The endpoint is protected by authentication middleware or CORS blockers.\n3. The endpoint returns HTML or redirects instead of the plain token.\nTest the URL directly in your browser: https://your-site.com/sleepnot-verify must return HTTP 200 with your exact sleepnot_... token.',
      },
    ],
  },
];

export default function FaqPage() {
  const [search, setSearch] = useState('');
  const [openItems, setOpenItems] = useState({ 'General & Concepts-0': true });

  const toggleItem = (key) => {
    setOpenItems((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const filteredCategories = useMemo(() => {
    if (!search.trim()) return FAQ_DATA;
    const q = search.toLowerCase();
    return FAQ_DATA.map((cat) => ({
      ...cat,
      items: cat.items.filter(
        (item) => item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q)
      ),
    })).filter((cat) => cat.items.length > 0);
  }, [search]);

  // Construct FAQPage JSON-LD for rich search results
  const allFaqItems = FAQ_DATA.flatMap((cat) => cat.items);
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: allFaqItems.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a.replace(/\n/g, '<br />'),
      },
    })),
  };

  return (
    <div className="py-12 md:py-20 min-h-[calc(100vh-64px)]">
      <MetaTags
        title="Frequently Asked Questions"
        description="Comprehensive FAQ for Sleepnot: how automated keep-alive pings work, hosting policies, /sleepnot-verify ownership verification, and troubleshooting."
        canonicalPath="/faq"
        jsonLd={faqJsonLd}
      />
      <Container size="5xl">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 mb-4">
            <HelpCircle className="w-3.5 h-3.5" /> Sleepnot Knowledge Base
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
            Frequently Asked Questions
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base leading-relaxed">
            Everything you need to know about automated keep-alive monitoring, cloud hosting etiquette, verification, and privacy.
          </p>

          {/* Search Input */}
          <div className="relative mt-8 max-w-xl mx-auto">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search answers (e.g., verification, Render terms, cold starts)..."
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm transition"
            />
          </div>
        </div>

        {/* Categories & Accordions */}
        {filteredCategories.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8">
            <HelpCircle className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
              No matching questions found
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-6">
              Couldn't find what you're looking for? Feel free to send your question directly to our team.
            </p>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-sm transition"
            >
              <span>Contact Support</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-10">
            {filteredCategories.map((cat) => (
              <div key={cat.category} className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
                  {cat.category}
                </h2>
                <div className="space-y-2.5">
                  {cat.items.map((item, idx) => {
                    const key = `${cat.category}-${idx}`;
                    const isOpen = Boolean(openItems[key]);
                    return (
                      <div
                        key={item.q}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl transition overflow-hidden shadow-sm dark:shadow-none hover:border-slate-300 dark:hover:border-slate-700"
                      >
                        <button
                          onClick={() => toggleItem(key)}
                          aria-expanded={isOpen}
                          className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 font-semibold text-slate-900 dark:text-white text-sm sm:text-base cursor-pointer"
                        >
                          <span>{item.q}</span>
                          <ChevronDown
                            className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                              isOpen ? 'rotate-180 text-emerald-600 dark:text-emerald-400' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-4 sm:px-5 pb-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800/80 pt-4 whitespace-pre-line">
                            {item.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Help Banner at the bottom */}
        <div className="mt-16 p-6 sm:p-8 bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Still have questions or need assistance?
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Our team typically responds to inquiries submitted through our contact form within 24–48 hours.
            </p>
          </div>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs sm:text-sm font-semibold transition shadow-md shadow-emerald-600/20 shrink-0"
          >
            <span>Ask a Question</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </Container>
    </div>
  );
}
