import React, { useState } from 'react';
import { Play, Pause, Trash2, Edit3, ShieldAlert, ShieldCheck, Zap, Globe, ArrowUpRight } from 'lucide-react';
import ResponseTimeChart from './ResponseTimeChart';

export default function SiteCard({
  site,
  onToggle,
  onDelete,
  onEdit,
  onOpenVerify,
  onPingNow,
}) {
  const [pinging, setPinging] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handlePingNow = async () => {
    setPinging(true);
    try {
      await onPingNow(site.id);
    } finally {
      setPinging(false);
    }
  };

  const handleToggle = async () => {
    setToggling(true);
    try {
      await onToggle(site.id);
    } finally {
      setToggling(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm(`Are you sure you want to delete "${site.name}"? This action cannot be undone.`)) {
      setDeleting(true);
      try {
        await onDelete(site.id);
      } finally {
        setDeleting(false);
      }
    }
  };

  // Status Badge Logic
  const isUp = (site.last_status && site.last_status >= 200 && site.last_status < 400) || site.status === 'online';
  const isUnverified = !site.verified;
  const isPaused = !site.active;

  let badge = {
    text: 'Online',
    bg: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
  };

  if (isUnverified) {
    badge = {
      text: 'Unverified',
      bg: 'bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-400 border-amber-200 dark:border-amber-500/20',
      dot: 'bg-amber-500 dark:bg-amber-400',
    };
  } else if (isPaused) {
    badge = {
      text: 'Paused',
      bg: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
      dot: 'bg-slate-500 dark:bg-slate-400',
    };
  } else if (site.last_status && !isUp) {
    badge = {
      text: `Down (${site.last_status})`,
      bg: 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/20',
      dot: 'bg-rose-500',
    };
  } else if (!site.last_ping_at && !isUp) {
    badge = {
      text: 'Pending Ping',
      bg: 'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-500/20',
      dot: 'bg-blue-500 dark:bg-blue-400',
    };
  }

  // Format last ping time
  const formatLastPing = (iso) => {
    if (!iso) return 'Never';
    try {
      const isoStr = String(iso);
      const d = new Date(isoStr + (isoStr.includes('Z') ? '' : 'Z'));
      if (isNaN(d.getTime())) return 'Just now';
      const diffMs = Date.now() - d.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Just now';
      if (diffMins === 1) return '1 min ago';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHrs = Math.floor(diffMins / 60);
      if (diffHrs < 24) return `${diffHrs}h ago`;
      return d.toLocaleDateString();
    } catch (e) {
      return 'Just now';
    }
  };

  const hasPingData = Boolean(site.last_ping_at && site.recent_pings && site.recent_pings.length > 0);

  return (
    <div className="bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-2xl p-6 shadow-[0_1px_2px_rgba(15,60,35,0.05)] hover:shadow-md dark:shadow-none hover:border-emerald-300 dark:hover:border-slate-700 transition-all flex flex-col justify-between group">
      <div>
        {/* Header: Title + Status Badge */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            <h3 className="font-semibold text-slate-900 dark:text-white text-base truncate flex items-center gap-2" title={site.name}>
              {site.name}
            </h3>
            <a
              href={site.url}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 mt-0.5 truncate transition font-mono"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{site.url}</span>
              <ArrowUpRight className="w-3 h-3 shrink-0 opacity-60" />
            </a>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border shrink-0 ${badge.bg}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
            {badge.text}
          </span>
        </div>

        {/* Verification banner if unverified (Calm outlined amber button) */}
        {isUnverified && (
          <div className="mb-4 p-3 bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/20 rounded-xl flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Verify ownership to activate automatic keep-alive pings.</span>
            </div>
            <button
              onClick={() => onOpenVerify(site)}
              className="px-2.5 py-1 text-xs font-medium border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/20 active:scale-[0.98] rounded-lg transition shrink-0 cursor-pointer"
            >
              Verify now
            </button>
          </div>
        )}

        {/* Key Metrics Row */}
        <div className="grid grid-cols-3 gap-2 py-3 border-y border-[#DCEBE2] dark:border-slate-800/80 my-3 text-center">
          <div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-medium">Interval</div>
            <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-0.5">Every {site.interval_min}m</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-medium">24h Uptime</div>
            <div className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {!hasPingData ? (
                <span className="text-slate-400 dark:text-slate-500 font-normal">No data</span>
              ) : (
                `${site.uptime_24h}%`
              )}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-medium">Last Ping</div>
            <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-0.5" title={site.last_ping_at || 'None'}>
              {formatLastPing(site.last_ping_at)}
            </div>
          </div>
        </div>

        {/* Latency & Status Info */}
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2 font-medium">
          <span>Response History</span>
          {site.last_status && (
            <span className="font-mono text-slate-700 dark:text-slate-300">
              Last: <span className={isUp ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400 font-semibold'}>{site.last_status}</span>
            </span>
          )}
        </div>

        {/* Recharts Area Chart */}
        <div className="mb-4">
          <ResponseTimeChart pings={site.recent_pings} />
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-3 border-t border-[#DCEBE2] dark:border-slate-800/60 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {/* Pause / Resume Button */}
          <button
            onClick={handleToggle}
            disabled={toggling}
            aria-label={site.active ? `Pause monitoring for ${site.name}` : `Resume monitoring for ${site.name}`}
            className={`p-2 rounded-lg text-xs font-medium border transition flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] ${
              site.active
                ? 'bg-white hover:bg-[#EAF5EE] text-slate-700 border-[#CFE3D6] dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:border-slate-700'
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30'
            }`}
            title={site.active ? 'Pause monitoring' : 'Resume monitoring'}
          >
            {site.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{site.active ? 'Pause' : 'Resume'}</span>
          </button>

          {/* Ping Now Button */}
          <button
            onClick={handlePingNow}
            disabled={pinging}
            aria-label={`Ping ${site.name} now`}
            className="p-2 rounded-lg text-xs font-medium bg-white hover:bg-[#EAF5EE] active:scale-[0.98] text-emerald-700 border border-[#CFE3D6] dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30 transition flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            title="Execute ping right now"
          >
            <Zap className={`w-3.5 h-3.5 ${pinging ? 'animate-bounce text-amber-500' : ''}`} />
            <span className="hidden sm:inline">{pinging ? 'Pinging...' : 'Ping now'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          {/* Verification info button */}
          <button
            onClick={() => onOpenVerify(site)}
            aria-label={`View verification instructions for ${site.name}`}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-[#EAF5EE] dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 rounded-lg transition cursor-pointer active:scale-[0.95]"
            title="View verification instructions"
          >
            <ShieldCheck className="w-4 h-4 text-amber-500" />
          </button>

          {/* Edit button */}
          <button
            onClick={() => onEdit(site)}
            aria-label={`Edit ${site.name}`}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-[#EAF5EE] dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 rounded-lg transition cursor-pointer active:scale-[0.95]"
            title="Edit settings"
          >
            <Edit3 className="w-4 h-4" />
          </button>

          {/* Delete button */}
          <button
            onClick={handleDelete}
            disabled={deleting}
            aria-label={`Delete ${site.name}`}
            className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 dark:text-slate-400 dark:hover:text-rose-400 rounded-lg transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.95]"
            title="Delete site"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
