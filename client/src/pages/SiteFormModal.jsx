import React, { useState, useEffect } from 'react';
import { X, Globe, Clock, Layers, AlertCircle, Info } from 'lucide-react';

function normalizeSiteUrl(inputUrl) {
  if (!inputUrl || typeof inputUrl !== 'string') return '';
  const trimmed = inputUrl.trim();
  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();
    const hostname = parsed.hostname.toLowerCase();
    const port = parsed.port ? `:${parsed.port}` : '';
    let pathname = parsed.pathname || '';
    if (pathname.length > 1 && pathname.endsWith('/')) {
      pathname = pathname.replace(/\/+$/, '');
    } else if (pathname === '/') {
      pathname = '';
    }
    const search = parsed.search || '';
    return `${protocol}//${hostname}${port}${pathname}${search}`;
  } catch (e) {
    return trimmed.toLowerCase().replace(/\/+$/, '');
  }
}

export default function SiteFormModal({ isOpen, onClose, onSubmit, editSite = null, existingSites = [] }) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [intervalMin, setIntervalMin] = useState(10);
  const [enableHours, setEnableHours] = useState(false);
  const [activeFrom, setActiveFrom] = useState('08:00');
  const [activeTo, setActiveTo] = useState('22:00');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Synchronize editSite data
  useEffect(() => {
    if (editSite) {
      setName(editSite.name || '');
      setUrl(editSite.url || '');
      setIntervalMin(editSite.interval_min || 10);
      if (editSite.active_from && editSite.active_to) {
        setEnableHours(true);
        setActiveFrom(editSite.active_from);
        setActiveTo(editSite.active_to);
      } else {
        setEnableHours(false);
      }
    } else {
      setName('');
      setUrl('');
      setIntervalMin(10);
      setEnableHours(false);
      setActiveFrom('08:00');
      setActiveTo('22:00');
    }
    setError('');
  }, [editSite, isOpen]);

  // Handle Escape key to dismiss modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Lock body scroll when modal is active
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const payload = {
      name: name.trim(),
      url: url.trim(),
      interval_min: Number(intervalMin),
      active_from: enableHours ? activeFrom : null,
      active_to: enableHours ? activeTo : null,
    };

    // Client-side duplicate check
    const normalizedTarget = normalizeSiteUrl(payload.url);
    const duplicate = (existingSites || []).find((s) => {
      const sId = s.id || s._id;
      const editId = editSite?.id || editSite?._id;
      if (editId && sId === editId) return false;
      return normalizeSiteUrl(s.url) === normalizedTarget;
    });

    if (duplicate) {
      setError(`You are already monitoring this URL under the name "${duplicate.name}". Please edit that monitor instead of adding a duplicate.`);
      setLoading(false);
      return;
    }

    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save site.');
    } finally {
      setLoading(false);
    }
  };

  const handleBackdropClick = (e) => {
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
      aria-labelledby="site-form-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          type="button"
          aria-label="Close modal"
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg hover:bg-[#EAF5EE] dark:hover:bg-slate-800 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 id="site-form-modal-title" className="text-xl font-bold text-slate-900 dark:text-white mb-1">
          {editSite ? 'Edit Monitored Site' : 'Add New Site'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
          {editSite ? 'Update keep-alive ping schedule or details' : 'Keep your deployed project alive with scheduled pings'}
        </p>

        <div className="mb-4 p-3 bg-[#F3F9F5] dark:bg-slate-950 border border-[#DCEBE2] dark:border-slate-800 rounded-xl text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2">
          <Info className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
          <span>
            Only add sites you own. Check your hosting provider's terms about keep-alive pings.{' '}
            <a href="/faq" target="_blank" rel="noreferrer" className="text-emerald-600 dark:text-emerald-400 underline font-medium">
              Learn more in FAQ
            </a>.
          </span>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-xl text-rose-700 dark:text-rose-300 text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="leading-snug">{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Site Name */}
          <div>
            <label
              htmlFor="site-name"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5 cursor-pointer"
            >
              Site / Project Name
            </label>
            <input
              id="site-name"
              type="text"
              required
              placeholder="e.g. My Portfolio API"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 bg-white dark:bg-slate-950 border border-[#DCEBE2] dark:border-slate-800 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-colors"
            />
          </div>

          {/* Site URL */}
          <div>
            <label
              htmlFor="site-url"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5 cursor-pointer"
            >
              Target URL
            </label>
            <input
              id="site-url"
              type="url"
              required
              placeholder="https://my-app.onrender.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full px-4 py-2.5 bg-white dark:bg-slate-950 border border-[#DCEBE2] dark:border-slate-800 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm font-mono focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-colors"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Must begin with http:// or https://. We recommend using a light endpoint (e.g. /health or homepage).
            </p>
          </div>

          {/* Interval */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Ping Interval
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { val: 5, label: '5 min', desc: 'Active apps' },
                { val: 10, label: '10 min', desc: 'Recommended' },
                { val: 14, label: '14 min', desc: 'Conservative' },
              ].map((opt) => (
                <button
                  type="button"
                  key={opt.val}
                  onClick={() => setIntervalMin(opt.val)}
                  className={`p-2.5 rounded-xl border text-center transition cursor-pointer ${
                    intervalMin === opt.val
                      ? 'bg-emerald-50 dark:bg-emerald-600/20 border-emerald-500 text-emerald-900 dark:text-white font-medium shadow-sm'
                      : 'bg-white dark:bg-slate-950 border-[#DCEBE2] dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="text-sm font-semibold">{opt.label}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Active Hours Toggle */}
          <div className="pt-2 border-t border-[#DCEBE2] dark:border-slate-800/80">
            <div className="flex items-center justify-between">
              <div>
                <label htmlFor="enableHours" className="text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer block">
                  Custom Active Hours
                </label>
                <p className="text-xs text-slate-500 dark:text-slate-400">Only ping during specific hours of the day</p>
              </div>
              <input
                type="checkbox"
                id="enableHours"
                checked={enableHours}
                onChange={(e) => setEnableHours(e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
              />
            </div>

            {enableHours && (
              <div className="grid grid-cols-2 gap-3 mt-3 p-3 bg-[#F3F9F5] dark:bg-slate-950 rounded-xl border border-[#DCEBE2] dark:border-slate-800 animate-in fade-in">
                <div>
                  <label htmlFor="active-from-time" className="block text-xs text-slate-600 dark:text-slate-400 mb-1 cursor-pointer">
                    Start Time
                  </label>
                  <input
                    id="active-from-time"
                    type="time"
                    value={activeFrom}
                    onChange={(e) => setActiveFrom(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-lg text-slate-900 dark:text-white text-xs focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label htmlFor="active-to-time" className="block text-xs text-slate-600 dark:text-slate-400 mb-1 cursor-pointer">
                    End Time
                  </label>
                  <input
                    id="active-to-time"
                    type="time"
                    value={activeTo}
                    onChange={(e) => setActiveTo(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-lg text-slate-900 dark:text-white text-xs focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Submit & Cancel */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#DCEBE2] dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg border border-[#CFE3D6] dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-[#EAF5EE] dark:hover:bg-slate-800 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 rounded-lg shadow-sm shadow-emerald-600/25 transition flex items-center gap-2 cursor-pointer active:scale-98"
            >
              {loading && <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />}
              {editSite ? 'Save changes' : 'Add site'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
