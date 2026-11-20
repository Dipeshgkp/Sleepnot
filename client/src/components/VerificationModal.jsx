import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Code2, AlertCircle } from 'lucide-react';
import Modal from './ui/Modal';
import Button from './ui/Button';
import { useToast } from '../context/ToastContext';

export default function VerificationModal({ site, isOpen, onClose, onVerified }) {
  const [copiedToken, setCopiedToken] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState('express');

  const toast = useToast();

  if (!isOpen || !site) return null;

  const verifyUrl = `${site.url.replace(/\/+$/, '')}/sleepnot-verify`;

  const copyToken = () => {
    navigator.clipboard.writeText(site.verify_token);
    setCopiedToken(true);
    if (toast?.success) toast.success('Token copied to clipboard');
    setTimeout(() => setCopiedToken(false), 2000);
  };

  const snippets = {
    express: `app.get('/sleepnot-verify', (req, res) => {\n  res.send('${site.verify_token}');\n});`,
    nextjs: `// app/sleepnot-verify/route.js\nexport async function GET() {\n  return new Response('${site.verify_token}');\n}`,
    fastapi: `@app.get("/sleepnot-verify")\ndef sleepnot_verify():\n    return "${site.verify_token}"`,
  };

  const copySnippet = () => {
    navigator.clipboard.writeText(snippets[activeTab]);
    setCopiedSnippet(true);
    if (toast?.success) toast.success('Code snippet copied to clipboard');
    setTimeout(() => setCopiedSnippet(false), 2000);
  };

  const handleVerify = async () => {
    setVerifying(true);
    setErrorMsg('');
    try {
      await onVerified(site.id);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Verification failed. Make sure your server returns the exact token.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Verify Site Ownership"
    >
      <div className="space-y-4 text-left">
        {errorMsg && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-500 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="leading-snug">{errorMsg}</div>
          </div>
        )}

        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          Create a public route on <strong className="text-[var(--text)]">{site.name}</strong> that returns your secret verification token:
        </p>

        {/* Verification URL */}
        <div>
          <div className="text-[11px] font-medium text-[var(--text-muted)] mb-1">Target URL</div>
          <div className="p-2.5 bg-[var(--surface-hover)] rounded-lg border border-[var(--border)] flex items-center justify-between font-mono text-xs text-[var(--text)] break-all">
            <span className="truncate">{verifyUrl}</span>
            <a
              href={verifyUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--text-muted)] hover:text-[var(--text)] ml-2 shrink-0 p-1"
              title="Open URL in new tab"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Token box with copy button */}
        <div>
          <div className="text-[11px] font-medium text-[var(--text-muted)] mb-1">Expected return token</div>
          <div className="p-2.5 bg-[var(--surface-hover)] rounded-lg border border-[var(--border)] flex items-center justify-between">
            <code className="text-xs font-mono text-emerald-500 break-all select-all font-medium">
              {site.verify_token}
            </code>
            <Button
              variant="secondary"
              size="sm"
              onClick={copyToken}
              className="ml-2 shrink-0"
            >
              {copiedToken ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedToken ? 'Copied' : 'Copy'}</span>
            </Button>
          </div>
        </div>

        {/* Snippets tabs */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-medium text-[var(--text-muted)] flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5" /> Quick snippet
            </span>
            <button
              onClick={copySnippet}
              className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text)] flex items-center gap-1 transition-colors"
            >
              {copiedSnippet ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
              <span>{copiedSnippet ? 'Copied snippet' : 'Copy code'}</span>
            </button>
          </div>

          <div className="flex gap-1.5 border-b border-[var(--border)] pb-2 mb-2">
            {[
              { id: 'express', label: 'Express.js' },
              { id: 'nextjs', label: 'Next.js (App Router)' },
              { id: 'fastapi', label: 'Python (FastAPI / Flask)' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`text-xs px-2.5 py-1 rounded-md transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[var(--surface-hover)] text-[var(--text)] font-medium border border-[var(--border)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <pre className="p-3 bg-[#0d0d10] text-[#e4e4e7] rounded-lg border border-[#27272a] text-xs font-mono overflow-x-auto leading-relaxed">
            {snippets[activeTab]}
          </pre>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border)]">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleVerify}
            disabled={verifying}
          >
            {verifying ? 'Checking...' : 'Check & Verify'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
