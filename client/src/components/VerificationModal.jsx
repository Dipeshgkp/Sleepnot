import React, { useState } from 'react';
import { Check, Copy, ShieldCheck, AlertCircle, X, ExternalLink, Code2 } from 'lucide-react';

export default function VerificationModal({ site, isOpen, onClose, onVerified }) {
  const [copySuccess, setCopySuccess] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState('express');

  if (!isOpen || !site) return null;

  const verifyUrl = `${site.url.replace(/\/+$/, '')}/wakeup-verify`;

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const handleVerify = async () => {
    setVerifying(true);
    setErrorMsg('');
    try {
      await onVerified(site.id);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Verification failed. Make sure your server returns the token.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Verify Site Ownership</h3>
            <p className="text-xs text-slate-400">Prevent abuse by proving you own this deployed project</p>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-300 text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="leading-snug">{errorMsg}</div>
          </div>
        )}

        <div className="space-y-4 text-sm text-slate-300">
          <p>
            To activate keep-alive pings for <strong className="text-white">{site.name}</strong>, create a public route at:
          </p>

          {/* Target URL */}
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between font-mono text-xs text-indigo-300 break-all">
            <span>{verifyUrl}</span>
            <a
              href={verifyUrl}
              target="_blank"
              rel="noreferrer"
              className="text-slate-400 hover:text-white ml-2 shrink-0 p-1"
              title="Open link"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>

          <p>This route must return the exact token below:</p>

          {/* Token box with copy button */}
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
            <code className="text-xs font-mono text-emerald-400 break-all">{site.verify_token}</code>
            <button
              onClick={() => copyToClipboard(site.verify_token)}
              className="ml-3 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg flex items-center gap-1.5 transition shrink-0"
            >
              {copySuccess ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copySuccess ? 'Copied' : 'Copy'}
            </button>
          </div>

          {/* Code snippet tabs */}
          <div>
            <div className="flex items-center gap-2 mb-2 text-xs font-medium text-slate-400">
              <Code2 className="w-3.5 h-3.5" /> Quick copy-paste snippet for your app:
            </div>
            <div className="flex gap-2 mb-2 border-b border-slate-800 pb-2">
              <button
                onClick={() => setActiveTab('express')}
                className={`text-xs px-2.5 py-1 rounded-md font-medium transition ${
                  activeTab === 'express' ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30' : 'text-slate-400 hover:text-white'
                }`}
              >
                Express.js
              </button>
              <button
                onClick={() => setActiveTab('nextjs')}
                className={`text-xs px-2.5 py-1 rounded-md font-medium transition ${
                  activeTab === 'nextjs' ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30' : 'text-slate-400 hover:text-white'
                }`}
              >
                Next.js (App Router)
              </button>
              <button
                onClick={() => setActiveTab('fastapi')}
                className={`text-xs px-2.5 py-1 rounded-md font-medium transition ${
                  activeTab === 'fastapi' ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30' : 'text-slate-400 hover:text-white'
                }`}
              >
                Python (FastAPI / Flask)
              </button>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto">
              {activeTab === 'express' && (
                <pre>{`app.get('/wakeup-verify', (req, res) => {\n  res.send('${site.verify_token}');\n});`}</pre>
              )}
              {activeTab === 'nextjs' && (
                <pre>{`// app/wakeup-verify/route.js\nexport async function GET() {\n  return new Response('${site.verify_token}');\n}`}</pre>
              )}
              {activeTab === 'fastapi' && (
                <pre>{`@app.get("/wakeup-verify")\ndef wakeup_verify():\n    return "${site.verify_token}"`}</pre>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            Close
          </button>
          <button
            onClick={handleVerify}
            disabled={verifying}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-lg shadow-md shadow-indigo-600/30 flex items-center gap-2 transition"
          >
            {verifying ? (
              <>
                <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                Check & Verify
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
