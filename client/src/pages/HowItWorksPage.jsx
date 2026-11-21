import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Container from '../components/Container';
import MetaTags from '../components/MetaTags';
import HowItWorksExample from '../components/HowItWorksExample';
import { Zap, ShieldCheck, Clock, CheckCircle2, Copy, Check, ArrowRight, Code2 } from 'lucide-react';

const SNIPPETS = {
  html: `<!-- Zero-Code Meta Tag: Paste in your public/index.html <head> -->\n<meta name="sleepnot-verify" content="your_token_here" />\n\n<!-- Or: create public/.well-known/sleepnot-verify.txt containing your_token_here -->`,
  express: `// Express.js
app.get('/sleepnot-verify', (req, res) => {
  res.send(process.env.SLEEPNOT_TOKEN || 'your_token_here');
});`,
  nextjs: `// Next.js (App Router: app/sleepnot-verify/route.js)
export function GET() {
  return new Response(process.env.SLEEPNOT_TOKEN || 'your_token_here', {
    status: 200,
    headers: { 'Content-Type': 'text/plain' },
  });
}`,
  fastapi: `# FastAPI (Python)
from fastapi import FastAPI
from fastapi.responses import PlainTextResponse

app = FastAPI()

@app.get('/sleepnot-verify', response_class=PlainTextResponse)
def sleepnot_verify():
    return 'your_token_here'`,
  flask: `# Flask (Python)
from flask import Flask
app = Flask(__name__)

@app.route('/sleepnot-verify')
def sleepnot_verify():
    return 'your_token_here'`,
  django: `# Django (urls.py)
from django.urls import path
from django.http import HttpResponse

def sleepnot_verify(request):
    return HttpResponse('your_token_here', content_type='text/plain')

urlpatterns = [
    path('sleepnot-verify', sleepnot_verify),
]`,
};

export default function HowItWorksPage() {
  const [activeTab, setActiveTab] = useState('html');
  const [copied, setCopied] = useState(false);

  const copyCode = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="py-12 md:py-20 min-h-[calc(100vh-64px)]">
      <MetaTags
        title="How It Works"
        description="Learn how Sleepnot prevents cold starts on Render, Koyeb, and Railway in 3 steps: configure URL, verify ownership, and relax."
        canonicalPath="/how-it-works"
      />
      <Container size="5xl">
        <div className="space-y-16">
          {/* Header */}
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 mb-4">
              <Zap className="w-3.5 h-3.5" /> 3-Minute Quickstart Guide
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
              How Sleepnot Keeps Your Apps Awake
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Eliminate 50-second cold starts on your deployed portfolio demos in 3 simple, transparent steps.
            </p>
          </div>

          {/* 3 Step Walkthrough */}
          <div className="space-y-6">
            {/* Step 1 */}
            <div className="bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row gap-6 items-start shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-600/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center font-bold text-lg shrink-0">
                1
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Add Your Deployed Service URL
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Paste your app's live URL and choose how often you want it pinged.
                </p>
                <div className="pt-1 flex items-center gap-2 text-xs text-slate-500">
                  <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Choose 5, 10, or 14 minutes with optional active daily hours.</span>
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row gap-6 items-start shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-600/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center font-bold text-lg shrink-0">
                2
              </div>
              <div className="space-y-4 flex-1">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Verify Ownership via HTML Meta Tag or /sleepnot-verify
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed mt-1">
                    Add a zero-code &lt;meta&gt; tag to your HTML, or expose a 1-line route returning your secret token to prove you own the site.
                  </p>
                </div>

                {/* Framework snippet tabs */}
                <div className="border border-[#DCEBE2] dark:border-slate-800 rounded-xl overflow-hidden bg-slate-950 text-slate-100">
                  <div className="flex flex-wrap items-center justify-between border-b border-slate-800 px-3 py-2 bg-slate-900/60 text-xs gap-2">
                    <div className="flex gap-1 overflow-x-auto">
                      {[
                        { id: 'html', label: 'HTML Meta (Zero-Code)' },
                        { id: 'express', label: 'Express.js' },
                        { id: 'nextjs', label: 'Next.js' },
                        { id: 'fastapi', label: 'FastAPI' },
                        { id: 'flask', label: 'Flask' },
                        { id: 'django', label: 'Django' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => setActiveTab(tab.id)}
                          className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                            activeTab === tab.id
                              ? 'bg-emerald-600 text-white'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => copyCode(SNIPPETS[activeTab])}
                      className="px-2.5 py-1 text-slate-400 hover:text-white rounded-lg flex items-center gap-1.5 transition text-xs cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy Snippet'}</span>
                    </button>
                  </div>

                  <pre className="p-4 font-mono text-xs overflow-x-auto leading-relaxed text-emerald-300">
                    {SNIPPETS[activeTab]}
                  </pre>
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row gap-6 items-start shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-600/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center font-bold text-lg shrink-0">
                3
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Zero Cold Starts & Downtime Alerts
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  We ping your app on schedule and notify you by email if it goes down.
                </p>
                <div className="pt-1 flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Includes 7-day latency charts and 24h uptime tracking.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Concrete Real-World End-to-End Walkthrough */}
          <HowItWorksExample />

          {/* CTA Box */}
          <div className="text-center py-10 bg-white dark:bg-slate-900/40 border border-[#DCEBE2] dark:border-slate-800 rounded-3xl p-8 space-y-4 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Ready to eliminate cold starts?
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              Join students and developers keeping their deployed projects alive. 5 free monitor slots included.
            </p>
            <div className="pt-2">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 px-7 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-sm transition shadow-lg shadow-emerald-600/20"
              >
                <span>Get Started in 2 Minutes</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
