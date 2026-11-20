import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import SiteCard from '../components/SiteCard';
import SiteFormModal from './SiteFormModal';
import VerificationModal from '../components/VerificationModal';
import { Plus, RefreshCw, AlertCircle, Zap, Shield, CheckCircle2, Clock, Activity, ArrowRight } from 'lucide-react';

export default function DashboardPage() {
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSite, setEditingSite] = useState(null);
  const [verifyingSite, setVerifyingSite] = useState(null);

  const fetchSites = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setRefreshing(true);
    try {
      const data = await api.getSites();
      setSites(data.sites || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load sites');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSites();

    // Auto refresh every 30 seconds to reflect cron pings
    const interval = setInterval(() => {
      fetchSites();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const handleCreateOrUpdate = async (siteData) => {
    if (editingSite) {
      await api.updateSite(editingSite.id, siteData);
    } else {
      const result = await api.createSite(siteData);
      // Prompt user to verify ownership immediately
      if (result.site && !result.site.verified) {
        setVerifyingSite(result.site);
      }
    }
    await fetchSites();
  };

  const handleToggle = async (siteId) => {
    await api.toggleSite(siteId);
    await fetchSites();
  };

  const handleDelete = async (siteId) => {
    await api.deleteSite(siteId);
    await fetchSites();
  };

  const handlePingNow = async (siteId) => {
    await api.pingNow(siteId);
    await fetchSites();
  };

  const handleVerify = async (siteId) => {
    await api.verifySite(siteId);
    await fetchSites();
  };

  const handleOpenEdit = (site) => {
    setEditingSite(site);
    setIsFormOpen(true);
  };

  const handleOpenAdd = () => {
    setEditingSite(null);
    setIsFormOpen(true);
  };

  // ----------------------------------------------------
  // KPI Strip Metrics Calculations
  // ----------------------------------------------------
  const totalSites = sites.length;
  const verifiedCount = sites.filter(s => s.verified).length;
  const upCount = sites.filter(s => s.verified && s.active && s.last_status >= 200 && s.last_status < 400).length;
  const issuesCount = sites.filter(s => !s.verified || !s.active || (s.last_status && (s.last_status < 200 || s.last_status >= 400))).length;

  // Average response time across all recorded recent pings
  const allLatencies = sites.flatMap(s => (s.recent_pings || []).map(p => p.response_ms)).filter(n => typeof n === 'number' && n > 0);
  const avgResponseTime = allLatencies.length > 0 ? Math.round(allLatencies.reduce((a, b) => a + b, 0) / allLatencies.length) : null;

  // 24h Global Uptime calculation across verified active monitors
  const activeMonitors = sites.filter(s => s.verified && s.active);
  const avgUptime = activeMonitors.length > 0
    ? (activeMonitors.reduce((acc, s) => acc + (s.uptime_24h !== undefined ? Number(s.uptime_24h) : 100), 0) / activeMonitors.length).toFixed(1)
    : (sites.length > 0 ? '100.0' : null);

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 transition-colors duration-150">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Top Header & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
              Monitored Sites
              <span className="text-xs font-mono font-medium px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700/60">
                {totalSites} / 5 slots
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 flex items-center gap-2">
              <span>Active keep-alive pings running automatically every 5–14 minutes to prevent free-tier sleep.</span>
              <a href="/faq" target="_blank" rel="noreferrer" className="text-emerald-600 dark:text-emerald-400 underline font-medium hidden sm:inline">Need help?</a>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => fetchSites(true)}
              disabled={refreshing}
              aria-label="Refresh status"
              className="p-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl shadow-sm dark:shadow-none transition flex items-center gap-1.5 text-xs font-medium cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Refresh status"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-600 dark:text-emerald-400' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              onClick={handleOpenAdd}
              disabled={totalSites >= 5}
              aria-label="Add new site"
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl shadow-lg shadow-emerald-600/25 transition flex items-center gap-2 text-sm font-semibold cursor-pointer active:scale-[0.98] disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Site</span>
            </button>
          </div>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="p-4 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-2xl text-rose-700 dark:text-rose-300 text-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
            <a href="/faq" target="_blank" rel="noreferrer" className="text-xs font-semibold underline shrink-0 hover:opacity-80">
              Need help? View FAQ
            </a>
          </div>
        )}

        {/* 4-Column Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI 1: Active Monitors */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm dark:shadow-none flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">Active Monitors</span>
                <Activity className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1.5">
                {totalSites} <span className="text-sm font-normal text-slate-400 dark:text-slate-500">/ 5 slots</span>
              </div>
            </div>
            <div className="mt-4">
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, (totalSites / 5) * 100)}%` }}
                />
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                {5 - totalSites} monitor slot{5 - totalSites === 1 ? '' : 's'} available
              </div>
            </div>
          </div>

          {/* KPI 2: System Status */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm dark:shadow-none flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">System Status</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5 truncate">
                {totalSites === 0 ? (
                  <span className="text-slate-400 dark:text-slate-500 font-normal text-lg">No monitors</span>
                ) : issuesCount === 0 ? (
                  <span className="text-emerald-600 dark:text-emerald-400 text-xl sm:text-2xl">All Operational</span>
                ) : (
                  <span className="text-amber-500 text-xl sm:text-2xl">{upCount} Up · {issuesCount} Issue{issuesCount === 1 ? '' : 's'}</span>
                )}
              </div>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-4 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Cron Keep-Alive Engine Active</span>
            </div>
          </div>

          {/* KPI 3: Avg Response Time */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm dark:shadow-none flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">Avg Latency</span>
                <Zap className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1.5">
                {avgResponseTime !== null ? `${avgResponseTime} ms` : '--'}
              </div>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-4">
              {allLatencies.length > 0 ? `Across ${allLatencies.length} recent ping sample${allLatencies.length === 1 ? '' : 's'}` : 'Awaiting ping telemetry'}
            </div>
          </div>

          {/* KPI 4: 24h Global Uptime */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm dark:shadow-none flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">24h Global Uptime</span>
                <Shield className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1.5">
                {avgUptime !== null ? `${avgUptime}%` : '--'}
              </div>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-4">
              {verifiedCount > 0 ? `${verifiedCount} verified site${verifiedCount === 1 ? '' : 's'} tracked` : 'Verify site to start calculating'}
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="py-20 flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 gap-3">
            <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm font-medium">Loading your monitored sites...</span>
          </div>
        )}

        {/* Full-Width Two-Column Onboarding Card for Empty State */}
        {!loading && sites.length === 0 && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-10 lg:p-12 shadow-sm dark:shadow-none">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left Column: Headline & CTA */}
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                  <Zap className="w-3.5 h-3.5" /> Keep-Alive Monitoring Engine Ready
                </div>
                
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
                  Keep your free-tier deployments alive 24/7 without cold starts
                </h2>
                
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                  Free hosting tiers (Render, Koyeb, Railway) put inactive apps to sleep after 15 minutes of inactivity, causing frustrating 50-second cold starts when portfolio visitors or recruiters view your demos. Sleepnot pings them automatically on schedule so they stay instant.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <button
                    onClick={handleOpenAdd}
                    aria-label="Add your first site"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white rounded-xl text-sm font-semibold shadow-lg shadow-emerald-600/25 transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Add Your First Site</span>
                  </button>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Takes under 2 minutes · 5 free slots included · <a href="/faq" target="_blank" rel="noreferrer" className="text-emerald-600 dark:text-emerald-400 underline font-medium">Need help?</a>
                  </span>
                </div>
              </div>

              {/* Right Column: 3-Step Quickstart Preview */}
              <div className="lg:col-span-5 bg-slate-50 dark:bg-slate-950/70 p-6 rounded-2xl border border-slate-200 dark:border-slate-800/80 space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  3-Minute Quickstart
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">Paste your deployed URL</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Choose a 5, 10, or 14-minute interval and optional active daily hours.</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">Add the /sleepnot-verify route</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Quick copy-paste 3-line token check to prove you own the backend.</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">Zero cold starts & outage alerts</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Automated pings keep containers warm; receive instant email alerts on downtime.</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Sites Grid (Full-bleed responsive layout) */}
        {!loading && sites.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {sites.map((site) => (
              <SiteCard
                key={site.id}
                site={site}
                onToggle={handleToggle}
                onDelete={handleDelete}
                onEdit={handleOpenEdit}
                onOpenVerify={(s) => setVerifyingSite(s)}
                onPingNow={handlePingNow}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Site Modal */}
      <SiteFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingSite(null);
        }}
        onSubmit={handleCreateOrUpdate}
        editSite={editingSite}
      />

      {/* Verification Instructions Modal */}
      <VerificationModal
        isOpen={!!verifyingSite}
        site={verifyingSite}
        onClose={() => setVerifyingSite(null)}
        onVerified={handleVerify}
      />
    </div>
  );
}
