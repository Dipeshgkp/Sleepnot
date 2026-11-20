import React, { useState } from 'react';
import Container from '../components/Container';
import MetaTags from '../components/MetaTags';
import siteConfig from '../config/site';
import { api } from '../services/api';
import { ShieldAlert, CheckCircle2, AlertCircle, Ban, Code2, Copy, Check } from 'lucide-react';

export default function AbusePage() {
  const [domain, setDomain] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedSnippet, setCopiedSnippet] = useState(null);

  const userAgentString = `Sleepnot/1.0 (+${siteConfig.SITE_URL.replace(/\/+$/, '')}/abuse)`;

  const copyToClipboard = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedSnippet(key);
    setTimeout(() => setCopiedSnippet(null), 2000);
  };

  const handleOptOut = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!domain.trim()) {
      setErrorMsg('Please enter a valid domain name.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.optOutDomain({
        domain: domain.trim(),
        reason: reason.trim() || 'Domain owner opt-out request',
      });
      setSuccessMsg(res.message || 'Your domain has been added to our opt-out blocklist.');
      setDomain('');
      setReason('');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit opt-out request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-12 md:py-20 min-h-[calc(100vh-64px)]">
      <MetaTags
        title="Report Abuse & Domain Opt-Out"
        description="Information on Sleepnot automated requests, User-Agent headers, webmaster blocking guides, and instant domain opt-out."
        canonicalPath="/abuse"
      />
      <Container size="5xl">
        <div className="space-y-12">
          {/* Header */}
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20 mb-4">
              <ShieldAlert className="w-3.5 h-3.5" /> Webmaster Protection & Transparency
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
              Report Abuse or Opt Out Your Domain
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Sleepnot is an automated keep-alive utility. If you are seeing requests from our service on your server logs, here is full transparency on what we do and how to permanently exclude your domain.
            </p>
          </div>

          {/* User-Agent Identification Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm dark:shadow-none space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Code2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              How Sleepnot Identifies Itself
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Every automated keep-alive request sent by Sleepnot is an HTTP GET request containing this exact User-Agent header:
            </p>
            <div className="flex items-center justify-between gap-4 p-4 bg-slate-950 text-slate-100 rounded-2xl font-mono text-xs sm:text-sm overflow-x-auto">
              <span>{userAgentString}</span>
              <button
                onClick={() => copyToClipboard(userAgentString, 'ua')}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 rounded-lg flex items-center gap-1.5 shrink-0 transition"
              >
                {copiedSnippet === 'ua' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSnippet === 'ua' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Sleepnot sends requests only to public HTTP/HTTPS URLs. It never submits form data, executes POST payloads, crawls links, or modifies server state.
            </p>
          </div>

          {/* Immediate Opt-Out Form */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 lg:p-10 shadow-sm dark:shadow-none">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 mb-3">
                <Ban className="w-3.5 h-3.5" /> Instant Domain Exclusion
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-2">
                Exclude Your Domain from Sleepnot
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                Submit your domain below. It will immediately be added to our global blocklist. Sleepnot will permanently prevent any user from adding, verifying, or pinging this domain.
              </p>

              {successMsg && (
                <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-2xl text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                  <div>
                    <div className="font-semibold">Opt-Out Confirmed</div>
                    <div className="mt-0.5">{successMsg}</div>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="mb-6 p-4 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-2xl text-rose-700 dark:text-rose-400 text-xs sm:text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleOptOut} className="space-y-4">
                <div>
                  <label htmlFor="optout-domain" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Domain to Exclude <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="optout-domain"
                    required
                    placeholder="example.com or sub.example.com"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="optout-reason" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Reason (Optional)
                  </label>
                  <input
                    type="text"
                    id="optout-reason"
                    placeholder="e.g., Domain owner requested exclusion, host policy restriction"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Adding to Blocklist...' : 'Opt Out This Domain'}
                </button>
              </form>
            </div>
          </div>

          {/* Web Server Blocking Guides */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm dark:shadow-none space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                How to Block Sleepnot on Your Web Server
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                If you manage your own web server or reverse proxy, you can also block Sleepnot requests locally by User-Agent:
              </p>
            </div>

            <div className="space-y-4">
              {/* Nginx */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  <span>Nginx Configuration</span>
                  <button
                    onClick={() =>
                      copyToClipboard(
                        `if ($http_user_agent ~* "Sleepnot") {\n    return 403;\n}`,
                        'nginx'
                      )
                    }
                    className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    {copiedSnippet === 'nginx' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <pre className="p-3 bg-slate-950 text-slate-100 rounded-xl font-mono text-xs overflow-x-auto">
{`if ($http_user_agent ~* "Sleepnot") {
    return 403;
}`}
                </pre>
              </div>

              {/* Express.js */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  <span>Node.js / Express Middleware</span>
                  <button
                    onClick={() =>
                      copyToClipboard(
                        `app.use((req, res, next) => {\n  if (req.headers['user-agent']?.includes('Sleepnot')) {\n    return res.status(403).send('Forbidden');\n  }\n  next();\n});`,
                        'express'
                      )
                    }
                    className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    {copiedSnippet === 'express' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <pre className="p-3 bg-slate-950 text-slate-100 rounded-xl font-mono text-xs overflow-x-auto">
{`app.use((req, res, next) => {
  if (req.headers['user-agent']?.includes('Sleepnot')) {
    return res.status(403).send('Forbidden');
  }
  next();
});`}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
