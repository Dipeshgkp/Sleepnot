import React, { useState } from 'react';
import { Play, Pause, Trash2, Pencil, Zap, ExternalLink, ShieldAlert } from 'lucide-react';
import ResponseTimeChart from './ResponseTimeChart';
import StatusDot from './ui/StatusDot';
import Button from './ui/Button';

export default function SiteCard({
  site,
  onToggle,
  onDeleteRequest,
  onEdit,
  onOpenVerify,
  onPingNow,
}) {
  const [pinging, setPinging] = useState(false);
  const [toggling, setToggling] = useState(false);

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

  // Determine status
  const isUp = site.last_status && site.last_status >= 200 && site.last_status < 400;
  let statusKey = 'up';
  let statusLabel = 'Up';

  if (!site.verified) {
    statusKey = 'unverified';
    statusLabel = 'Unverified';
  } else if (!site.active) {
    statusKey = 'paused';
    statusLabel = 'Paused';
  } else if (site.last_status && !isUp) {
    statusKey = 'down';
    statusLabel = `Down (${site.last_status})`;
  } else if (!site.last_ping_at) {
    statusKey = 'paused';
    statusLabel = 'Pending';
  }

  // Format last ping time
  const formatLastPing = (iso) => {
    if (!iso) return 'Never';
    try {
      const d = new Date(iso + (iso.includes('Z') ? '' : 'Z'));
      const diffMs = Date.now() - d.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Just now';
      if (diffMins === 1) return '1m ago';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHrs = Math.floor(diffMins / 60);
      if (diffHrs < 24) return `${diffHrs}h ago`;
      return d.toLocaleDateString();
    } catch (e) {
      return iso;
    }
  };

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--text-muted)] transition-colors flex flex-col justify-between text-left">
      <div>
        {/* Header: Title + Status */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            <h3 className="font-semibold text-[var(--text)] text-sm truncate" title={site.name}>
              {site.name}
            </h3>
            <a
              href={site.url}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-mono text-[var(--text-muted)] hover:text-[var(--text)] flex items-center gap-1 mt-0.5 truncate transition-colors"
            >
              <span className="truncate">{site.url}</span>
              <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
            </a>
          </div>

          <StatusDot status={statusKey} label={statusLabel} />
        </div>

        {/* Verification banner if unverified */}
        {!site.verified && (
          <div className="my-3 p-2.5 rounded-lg border border-amber-500/20 bg-amber-500/5 text-amber-600 dark:text-amber-400 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 truncate">
              <ShieldAlert className="w-4 h-4 shrink-0 text-amber-500" strokeWidth={1.75} />
              <span className="truncate">Ownership verification required</span>
            </div>
            <button
              onClick={() => onOpenVerify(site)}
              className="px-2 py-0.5 rounded text-xs font-medium bg-amber-500 text-black hover:bg-amber-400 transition-colors shrink-0"
            >
              Verify
            </button>
          </div>
        )}

        {/* Metrics Row */}
        <div className="grid grid-cols-3 gap-2 py-3 border-y border-[var(--border)] my-3 text-left">
          <div>
            <div className="text-[11px] text-[var(--text-muted)]">Interval</div>
            <div className="text-xs font-medium text-[var(--text)] mt-0.5">Every {site.interval_min}m</div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-muted)]">24h Uptime</div>
            <div className="text-xs font-medium text-emerald-500 mt-0.5">{site.uptime_24h}%</div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-muted)]">Last Ping</div>
            <div className="text-xs font-medium text-[var(--text)] mt-0.5" title={site.last_ping_at || 'Never'}>
              {formatLastPing(site.last_ping_at)}
            </div>
          </div>
        </div>

        {/* Latency Telemetry Header */}
        <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] mb-1.5">
          <span>Response latency</span>
          {site.last_status && (
            <span className="font-mono">
              Status <span className={isUp ? 'text-emerald-500' : 'text-rose-500'}>{site.last_status}</span>
            </span>
          )}
        </div>

        {/* Chart */}
        <div className="mb-4">
          <ResponseTimeChart pings={site.recent_pings} />
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleToggle}
            disabled={toggling}
            aria-label={site.active ? 'Pause monitoring' : 'Resume monitoring'}
            title={site.active ? 'Pause' : 'Resume'}
          >
            {site.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{site.active ? 'Pause' : 'Resume'}</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={handlePingNow}
            disabled={pinging}
            aria-label="Ping now"
            title="Ping now"
          >
            <Zap className={`w-3.5 h-3.5 ${pinging ? 'animate-pulse text-amber-500' : ''}`} />
            <span>{pinging ? 'Pinging...' : 'Ping now'}</span>
          </Button>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onOpenVerify(site)}
            aria-label="Verify ownership instructions"
            title="Verify ownership"
          >
            <ShieldAlert className="w-4 h-4 text-amber-500" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => onEdit(site)}
            aria-label="Edit site"
            title="Edit settings"
          >
            <Pencil className="w-4 h-4" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDeleteRequest(site)}
            className="hover:text-rose-500 hover:bg-rose-500/10"
            aria-label="Delete site"
            title="Delete site"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
