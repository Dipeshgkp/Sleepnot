import React, { useState, useEffect } from 'react';
import { Check, Copy, ShieldCheck, AlertCircle, X, ExternalLink, Code2 } from 'lucide-react';

export default function VerificationModal({ site, isOpen, onClose, onVerified }) {
  const [copySuccess, setCopySuccess] = useState(false);
  const [snippetCopySuccess, setSnippetCopySuccess] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState('express');

  // Handle Escape key to dismiss modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !verifying) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, verifying]);

  // Lock body scroll when modal is active
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen || !site) return null;

  const verifyUrl = `${site.url.replace(/\/+$/, '')}/sleepnot-verify`;

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const snippets = {
    express: `app.get('/sleepnot-verify', (req, res) => {\n  res.send('${site.verify_token}');\n});`,
    nextjs: `// app/sleepnot-verify/route.js\nexport async function GET() {\n  return new Response('${site.verify_token}');\n}`,
    fastapi: `@app.get("/sleepnot-verify")\ndef sleepnot_verify():\n    return "${site.verify_token}"`,
  };

  const copySnippet = () => {
    navigator.clipboard.writeText(snippets[activeTab]);
    setSnippetCopySuccess(true);
    setTimeout(() => setSnippetCopySuccess(false), 2000);
  };

  const handleVerify = async () => {
    const targetId = site.id || site._id;
    if (!targetId) {
      setErrorMsg('Site ID is missing');
      return;
    }

    setVerifying(true);
    setErrorMsg('');

    try {
      await onVerified(targetId);
      onClose();
    } catch (err) {
      console.error('Verification error:', err);
      const message =
        err.response?.data?.error ||
        err.data?.error ||
        err.message ||
        'Verification failed. Make sure your server returns the token.';
      setErrorMsg(message);
    } finally {
      setVerifying(false);
    }
  };

  const handleBackdropClick = (e) => {
    if (verifying) return;
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verify-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          type="button"
          disabled={verifying}
          aria-label="Close modal"
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg hover:bg-[#EAF5EE] dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 id="verify-modal-title" className="text-lg font-semibold text-slate-900 dark:text-white">
              Verify Site Ownership
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Prove you own this project before pings begin</p>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-xl text-rose-700 dark:text-rose-300 text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="leading-snug">{errorMsg}</div>
          </div>
        )}

        <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
          <p>
            To activate keep-alive pings for <strong className="text-slate-900 dark:text-white">{site.name}</strong>, create a public route at:
          </p>

          {/* Target URL */}
          <div className="p-3 bg-[#F3F9F5] dark:bg-slate-950 rounded-xl border border-[#DCEBE2] dark:border-slate-800 flex items-center justify-between font-mono text-xs text-emerald-700 dark:text-emerald-400 font-semibold break-all">
            <span>{verifyUrl}</span>
            <a
              href={verifyUrl}
              target="_blank"
              rel="noreferrer"
              className="text-slate-400 hover:text-slate-700 dark:hover:text-white ml-2 shrink-0 p-1 transition-colors"
              title="Open link in new tab"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>

          <p>This route must return the exact token below:</p>

          {/* Token box with copy button */}
          <div className="p-3 bg-[#F3F9F5] dark:bg-slate-950 rounded-xl border border-[#DCEBE2] dark:border-slate-800 flex items-center justify-between gap-3">
            <code className="text-xs font-mono text-emerald-700 dark:text-emerald-400 break-all font-semibold select-all">
              {site.verify_token}
            </code>
            <button
              onClick={() => copyToClipboard(site.verify_token)}
              type="button"
              className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-[#CFE3D6] dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-medium rounded-lg flex items-center gap-1.5 hover:bg-[#EAF5EE] dark:hover:bg-slate-700 transition shrink-0 cursor-pointer active:scale-95"
            >
              {copySuccess ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copySuccess ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          {/* Code snippet tabs */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                <Code2 className="w-3.5 h-3.5" /> Quick copy-paste snippet for your app:
              </div>
              <button
                type="button"
                onClick={copySnippet}
                className="text-xs text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 flex items-center gap-1 font-medium transition cursor-pointer"
              >
                {snippetCopySuccess ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Copied Snippet!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Snippet</span>
                  </>
                )}
              </button>
            </div>
            <div className="flex gap-2 mb-2 border-b border-[#DCEBE2] dark:border-slate-800 pb-2">
              <button
                type="button"
                onClick={() => setActiveTab('express')}
                className={`text-xs px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                  activeTab === 'express'
                    ? 'bg-emerald-50 dark:bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Express.js
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('nextjs')}
                className={`text-xs px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                  activeTab === 'nextjs'
                    ? 'bg-emerald-50 dark:bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Next.js (App Router)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('fastapi')}
                className={`text-xs px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                  activeTab === 'fastapi'
                    ? 'bg-emerald-50 dark:bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Python (FastAPI / Flask)
              </button>
            </div>

            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-xs font-mono text-slate-200 overflow-x-auto shadow-inner">
              <pre>{snippets[activeTab]}</pre>
            </div>
          </div>
        </div>

        {verifying && (
          <div className="mt-4 p-3 bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/20 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5 animate-pulse">
            <span className="w-3.5 h-3.5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin shrink-0" />
            <span>Pinging verification route... Free-tier instances on Render may take up to 60s on cold start.</span>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-[#DCEBE2] dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={verifying}
            className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg border border-[#CFE3D6] dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-[#EAF5EE] dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleVerify}
            disabled={verifying}
            className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 rounded-lg shadow-sm shadow-emerald-600/25 flex items-center gap-2 transition cursor-pointer active:scale-98 disabled:cursor-wait"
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
