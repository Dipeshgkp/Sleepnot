import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Clock,
  Globe,
  Mail,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Zap,
} from 'lucide-react';

export default function HowItWorksExample() {
  const [verifyMode, setVerifyMode] = useState('auto'); // 'auto' | 'manual'
  const [activeSnippetTab, setActiveSnippetTab] = useState('html');
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  const demoToken = 'sleepnot_9f3a2c71';
  const demoUrl = 'https://aarav-portfolio.onrender.com';
  const demoVerifyUrl = `${demoUrl}/sleepnot-verify`;

  const codeSnippets = {
    html: `<!-- Zero-Code Meta Tag: Paste inside index.html <head> -->\n<meta name="sleepnot-verify" content="${demoToken}" />`,
    express: `// Express.js route\napp.get('/sleepnot-verify', (req, res) => res.send('${demoToken}'));`,
    nextjs: `// Next.js: app/sleepnot-verify/route.js\nexport async function GET() {\n  return new Response('${demoToken}');\n}`,
    python: `# FastAPI / Flask\n@app.get('/sleepnot-verify')\ndef verify():\n    return '${demoToken}'`,
  };

  const handleCopySnippet = () => {
    navigator.clipboard.writeText(codeSnippets[activeSnippetTab]);
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 2000);
  };

  const handleCopyToken = () => {
    navigator.clipboard.writeText(demoToken);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2000);
  };

  return (
    <div className="mt-20 pt-16 border-t border-[#DCEBE2] dark:border-slate-800" id="example">
      {/* Header with Example Badge */}
      <div className="text-center max-w-3xl mx-auto mb-12">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 uppercase tracking-wider mb-3">
          Example
        </div>
        <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-3">
          See it in action
        </h3>
        <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base leading-relaxed">
          Follow one real-world example from start to finish.
        </p>

        {/* Story Intro Card */}
        <div className="mt-6 p-4 sm:p-5 text-left bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-2xl shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            <strong className="text-slate-900 dark:text-white font-semibold">Aarav is a student.</strong> He built a portfolio backend and deployed it free on Render at{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#F3F9F5] dark:bg-slate-950 border border-[#DCEBE2] dark:border-slate-800 font-mono text-emerald-700 dark:text-emerald-400 text-xs">
              https://aarav-portfolio.onrender.com
            </code>
            . After 15 minutes without visitors, Render puts it to sleep. When a recruiter opens his link, the page hangs for about 50 seconds while the container spins back up. He uses Sleepnot to prevent that.
          </p>
        </div>
      </div>

      {/* Problem Comparison Strip (Without vs. With Sleepnot) */}
      <div className="mb-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Panel 1: Without Sleepnot */}
          <div
            className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/40 rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none flex flex-col justify-between"
            aria-label="Timeline without Sleepnot: 50 second cold start delay"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> Without Sleepnot
                </span>
                <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 px-2 py-0.5 rounded-full">
                  Cold-start delay
                </span>
              </div>

              {/* SVG / HTML Timeline graphic */}
              <div className="relative py-4">
                <div className="h-1 bg-rose-100 dark:bg-rose-950 rounded-full w-full absolute top-1/2 -translate-y-1/2" />
                <div className="relative flex justify-between items-center text-center">
                  {/* Point 1: 9:00 */}
                  <div className="flex flex-col items-center">
                    <div className="w-4 h-4 rounded-full bg-slate-300 dark:bg-slate-700 border-2 border-white dark:border-slate-900 z-10" />
                    <span className="mt-2 text-[11px] font-medium text-slate-800 dark:text-slate-200">9:00</span>
                    <span className="text-[10px] text-slate-500">Last visit</span>
                  </div>

                  {/* Point 2: 9:15 */}
                  <div className="flex flex-col items-center">
                    <div className="w-4 h-4 rounded-full bg-rose-400 dark:bg-rose-500 border-2 border-white dark:border-slate-900 z-10" />
                    <span className="mt-2 text-[11px] font-medium text-rose-700 dark:text-rose-400">9:15</span>
                    <span className="text-[10px] text-slate-500">App sleeps</span>
                  </div>

                  {/* Point 3: 11:30 */}
                  <div className="flex flex-col items-center">
                    <div className="w-4 h-4 rounded-full bg-rose-600 dark:bg-rose-400 border-2 border-white dark:border-slate-900 z-10" />
                    <span className="mt-2 text-[11px] font-medium text-slate-800 dark:text-slate-200">11:30</span>
                    <span className="text-[10px] text-slate-500">Recruiter opens</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-rose-100 dark:border-rose-900/30 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Recruiter experience:</span>
              <span className="font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 px-2.5 py-1 rounded-md border border-rose-200 dark:border-rose-500/20">
                Loading... ~50 seconds
              </span>
            </div>
          </div>

          {/* Panel 2: With Sleepnot */}
          <div
            className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none flex flex-col justify-between"
            aria-label="Timeline with Sleepnot: Instant loading with 10-minute automated keep-alive pings"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <Zap className="w-4 h-4" /> With Sleepnot
                </span>
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 px-2 py-0.5 rounded-full">
                  Always warm
                </span>
              </div>

              {/* SVG / HTML Timeline graphic */}
              <div className="relative py-4">
                <div className="h-1 bg-emerald-100 dark:bg-emerald-950 rounded-full w-full absolute top-1/2 -translate-y-1/2" />
                <div className="relative flex justify-between items-center text-center">
                  {/* Point 1: 9:00 */}
                  <div className="flex flex-col items-center">
                    <div className="w-4 h-4 rounded-full bg-emerald-500 dark:bg-emerald-400 border-2 border-white dark:border-slate-900 z-10" />
                    <span className="mt-2 text-[11px] font-medium text-slate-800 dark:text-slate-200">9:00</span>
                    <span className="text-[10px] text-slate-500">Visit</span>
                  </div>

                  {/* Pings in between */}
                  <div className="flex items-center gap-1 sm:gap-2 shrink min-w-0">
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 dark:bg-emerald-500 shrink-0" title="Ping at 9:10" />
                    <span className="hidden sm:inline-block w-2 h-2 rounded-full bg-emerald-400 dark:bg-emerald-500 shrink-0" title="Ping at 9:20" />
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium px-0.5 sm:px-1 whitespace-nowrap">
                      pings every 10m
                    </span>
                    <span className="hidden sm:inline-block w-2 h-2 rounded-full bg-emerald-400 dark:bg-emerald-500 shrink-0" title="Ping at 11:20" />
                  </div>

                  {/* Point 3: 11:30 */}
                  <div className="flex flex-col items-center">
                    <div className="w-4 h-4 rounded-full bg-emerald-600 dark:bg-emerald-400 border-2 border-white dark:border-slate-900 z-10" />
                    <span className="mt-2 text-[11px] font-medium text-slate-800 dark:text-slate-200">11:30</span>
                    <span className="text-[10px] text-slate-500">Recruiter opens</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-emerald-100 dark:border-emerald-900/30 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Recruiter experience:</span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-500/20">
                Loads instantly
              </span>
            </div>
          </div>
        </div>

        {/* Muted disclaimer note */}
        <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-3">
          * Cold-start times vary by platform and app. Sleepnot does not claim exact guarantees.
        </p>
      </div>

      {/* Step-by-Step Walkthrough */}
      <div className="space-y-12">
        {/* Step 1: Add your app URL */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white dark:bg-slate-900/60 border border-[#DCEBE2] dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none w-full min-w-0 overflow-hidden">
          <div className="lg:col-span-5 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
              Step 1
            </div>
            <h4 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Add your app URL
            </h4>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Paste the link of your deployed app and choose how often to ping it.
            </p>
          </div>

          {/* Mini UI Mock: Add Site Form */}
          <div className="lg:col-span-7">
            <div className="bg-[#F3F9F5] dark:bg-slate-950 border border-[#DCEBE2] dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-[#DCEBE2] dark:border-slate-800/80 pb-3">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Add New Site
                </span>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                  5 free slots
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                  Site / Project Name
                </label>
                <input
                  type="text"
                  readOnly
                  value="Aarav portfolio"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-lg text-xs font-medium text-slate-900 dark:text-white cursor-default select-none focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                  Target URL
                </label>
                <input
                  type="text"
                  readOnly
                  value="https://aarav-portfolio.onrender.com"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-lg text-xs font-mono text-slate-900 dark:text-white cursor-default select-none focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                  Ping Interval
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <div className="text-center py-1.5 rounded-lg border border-[#DCEBE2] dark:border-slate-800 text-xs text-slate-500 bg-white dark:bg-slate-900">
                    5 min
                  </div>
                  <div className="text-center py-1.5 rounded-lg border border-emerald-600 bg-emerald-600 text-white font-medium text-xs flex items-center justify-center gap-1 shadow-sm">
                    <Check className="w-3.5 h-3.5" /> 10 min
                  </div>
                  <div className="text-center py-1.5 rounded-lg border border-[#DCEBE2] dark:border-slate-800 text-xs text-slate-500 bg-white dark:bg-slate-900">
                    14 min
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1 text-slate-500 dark:text-slate-400">
                <span>Active hours only</span>
                <span className="font-medium text-slate-400">Disabled (runs 24/7)</span>
              </div>

              <button
                type="button"
                className="w-full py-2 bg-emerald-600 text-white text-xs font-medium rounded-lg shadow-sm cursor-default"
              >
                Add site
              </button>
            </div>
          </div>
        </div>

        {/* Step 2: Instant Auto-Activation */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white dark:bg-slate-900/60 border border-[#DCEBE2] dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none w-full min-w-0 overflow-hidden">
          <div className="lg:col-span-5 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
              Step 2
            </div>
            <h4 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Instant Auto-Activation
            </h4>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Zero code required! When you click <strong>Add site</strong>, Sleepnot automatically tests your live URL in the background. If your app is deployed and awake, it is activated and online instantly.
            </p>
            <div className="p-3 bg-[#F3F9F5] dark:bg-slate-950 border border-[#DCEBE2] dark:border-slate-800 rounded-xl text-xs text-slate-600 dark:text-slate-400 space-y-1">
              <span className="font-semibold text-slate-800 dark:text-slate-200">💤 What if my app is sleeping?</span>
              <p className="text-[11px] leading-relaxed">
                If your app is currently asleep and takes &gt;60s to boot up, Sleepnot provides a zero-code HTML <code className="text-emerald-600 font-mono">&lt;meta&gt;</code> tag or route snippet as a seamless fallback.
              </p>
            </div>
          </div>

          {/* Mini UI Mock: Auto-Activation vs Fallback View */}
          <div className="lg:col-span-7">
            {verifyMode === 'auto' ? (
              <div className="bg-[#F3F9F5] dark:bg-slate-950 border border-[#DCEBE2] dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-[#DCEBE2] dark:border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                      ✓
                    </div>
                    <span>Background Auto-Verification</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Auto-Verified
                  </span>
                </div>

                {/* Target check */}
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Target Service Checked
                  </span>
                  <div className="px-3 py-2 bg-white dark:bg-slate-900 rounded-lg border border-[#DCEBE2] dark:border-slate-800 font-mono text-xs text-slate-800 dark:text-slate-200 flex items-center justify-between">
                    <span className="truncate">{demoUrl}</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold text-[11px] shrink-0 ml-2">200 OK (78ms)</span>
                  </div>
                </div>

                {/* Activated state callout */}
                <div className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/30 rounded-xl space-y-1">
                  <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Zero Code Setup — Monitoring Activated Instantly!
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400/90 leading-relaxed">
                    Sleepnot reached your deployed container and confirmed it is responsive. Keep-alive pings are now running every 10 minutes.
                  </p>
                </div>

                {/* Action summary row */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="p-2.5 bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-lg text-center">
                    <div className="text-[10px] uppercase font-semibold text-slate-400">Status</div>
                    <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">● Active & Online</div>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-lg text-center">
                    <div className="text-[10px] uppercase font-semibold text-slate-400">Keep-Alive Cycle</div>
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-0.5">Every 10 min (24/7)</div>
                  </div>
                </div>

                {/* Toggle to view fallback */}
                <div className="pt-2 border-t border-[#DCEBE2] dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                  <span>App was sleeping when adding?</span>
                  <button
                    type="button"
                    onClick={() => setVerifyMode('manual')}
                    className="text-emerald-600 dark:text-emerald-400 hover:underline font-medium cursor-pointer"
                  >
                    View Sleeping Site Fallback →
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-[#F3F9F5] dark:bg-slate-950 border border-[#DCEBE2] dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3.5">
                <div className="flex items-center justify-between border-b border-[#DCEBE2] dark:border-slate-800/80 pb-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Sleeping Site Fallback Verification</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVerifyMode('auto')}
                    className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    ← Back to Auto-Activation
                  </button>
                </div>

                {/* Verify Route URL */}
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    1. Target Verification Endpoint
                  </span>
                  <div className="px-3 py-2 bg-white dark:bg-slate-900 rounded-lg border border-[#DCEBE2] dark:border-slate-800 font-mono text-xs text-emerald-700 dark:text-emerald-400 font-semibold break-all">
                    {demoVerifyUrl}
                  </div>
                </div>

                {/* Token with copy */}
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    2. Your Secret Token
                  </span>
                  <div className="flex items-center justify-between gap-2 p-2 bg-white dark:bg-slate-900 rounded-lg border border-[#DCEBE2] dark:border-slate-800">
                    <code className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-semibold px-1">
                      {demoToken}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyToken}
                      className="px-2.5 py-1 text-xs font-medium rounded border border-[#CFE3D6] dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-[#EAF5EE] dark:hover:bg-slate-700 transition flex items-center gap-1 cursor-pointer"
                    >
                      {copiedToken ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Snippet Block with Tabs and Copy Button */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      3. Code Snippet
                    </span>
                    <button
                      type="button"
                      onClick={handleCopySnippet}
                      className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 font-medium cursor-pointer"
                    >
                      {copiedSnippet ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy code</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="border border-[#DCEBE2] dark:border-slate-800 rounded-lg overflow-hidden bg-slate-950 text-slate-100">
                    <div className="flex items-center border-b border-slate-800 bg-slate-900/70 px-2 py-1 gap-1 text-[11px] overflow-x-auto">
                      {[
                        { id: 'html', label: 'HTML Meta (Zero-Code)' },
                        { id: 'express', label: 'Express' },
                        { id: 'nextjs', label: 'Next.js' },
                        { id: 'python', label: 'Python' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveSnippetTab(tab.id)}
                          className={`px-2.5 py-1 rounded transition cursor-pointer font-medium ${
                            activeSnippetTab === tab.id
                              ? 'bg-emerald-600 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <pre className="p-3 text-[11px] font-mono leading-relaxed text-emerald-300 overflow-x-auto whitespace-pre max-w-full">
                      {codeSnippets[activeSnippetTab]}
                    </pre>
                  </div>
                </div>

                <button
                  type="button"
                  className="w-full py-2 bg-emerald-600 text-white text-xs font-medium rounded-lg shadow-sm cursor-default"
                >
                  Check and verify
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Step 3: Relax */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white dark:bg-slate-900/60 border border-[#DCEBE2] dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none w-full min-w-0 overflow-hidden">
          <div className="lg:col-span-5 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
              Step 3
            </div>
            <h4 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Relax
            </h4>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Sleepnot pings it every 10 minutes. If the app goes down, you get an email once, and another when it recovers.
            </p>
          </div>

          {/* Mini UI Mock: SiteCard + Alert notification */}
          <div className="lg:col-span-7 space-y-4">
            {/* Mock Site Card */}
            <div className="bg-[#F3F9F5] dark:bg-slate-950 border border-[#DCEBE2] dark:border-slate-800 rounded-xl p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <h5 className="font-semibold text-slate-900 dark:text-white text-sm">
                    Aarav portfolio
                  </h5>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 font-mono mt-0.5">
                    <Globe className="w-3 h-3 text-slate-400" />
                    <span>{demoUrl}</span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                  Up
                </span>
              </div>

              {/* Metrics Row */}
              <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-[#DCEBE2] dark:border-slate-800 text-center my-2">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider font-medium">Interval</div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-0.5">Every 10m</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider font-medium">24h Uptime</div>
                  <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">100%</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider font-medium">Last Ping</div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-0.5">2m ago</div>
                </div>
              </div>

              {/* Sparkline Graphic */}
              <div className="pt-2 flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-500">Latency telemetry</span>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-mono font-medium">
                  Avg latency ~142ms
                </span>
              </div>
              <div className="mt-1.5 h-8 w-full bg-white dark:bg-slate-900 rounded border border-[#DCEBE2] dark:border-slate-800/80 p-1 flex items-end justify-between gap-1">
                {[45, 52, 48, 42, 50, 46, 44, 49, 41, 45, 47, 43].map((val, idx) => (
                  <div
                    key={idx}
                    style={{ height: `${val}%` }}
                    className="flex-1 bg-emerald-400 dark:bg-emerald-500/60 rounded-t-sm"
                    title={`Ping ${idx + 1}: ${120 + val}ms`}
                  />
                ))}
              </div>
            </div>

            {/* Mock Email Alert Card */}
            <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/40 rounded-xl p-4 shadow-sm flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0 mt-0.5">
                <Mail className="w-4 h-4" />
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Sleepnot Alert
                  </span>
                  <span className="text-[10px] bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20 px-1.5 py-0.2 rounded font-medium">
                    Automated notice
                  </span>
                </div>
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  Site down: Aarav portfolio. 3 failed pings in a row.
                </p>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                  Deduplicated email alert sent to your inbox. You'll receive a follow-up email as soon as service recovers.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Line Under Walkthrough */}
      <div className="mt-12 text-center border-t border-[#DCEBE2] dark:border-slate-800 pt-8 space-y-3">
        <p className="text-sm text-slate-700 dark:text-slate-300">
          Not using Render? The same steps work for <span className="font-medium text-slate-900 dark:text-white">Koyeb</span>,{' '}
          <span className="font-medium text-slate-900 dark:text-white">Railway</span>,{' '}
          <span className="font-medium text-slate-900 dark:text-white">Fly.io</span>, and{' '}
          <span className="font-medium text-slate-900 dark:text-white">Glitch</span>.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium">
          <Link
            to="/faq"
            className="text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 underline underline-offset-4 transition"
          >
            Read the FAQ
          </Link>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <Link
            to="/signup"
            className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-semibold inline-flex items-center gap-1 transition"
          >
            <span>Start for free</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
