import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { RefreshCw, AlertCircle, Zap, ShieldAlert } from 'lucide-react';
import { getSites, createSite, updateSite, toggleSite, deleteSite, verifySite, pingSiteNow } from '../services/api';
import SiteCard from '../components/SiteCard';
import SiteFormModal from './SiteFormModal';
import VerificationModal from '../components/VerificationModal';

export default function DashboardPage() {
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Modal States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSite, setEditingSite] = useState(null);
  const [verifyingSite, setVerifyingSite] = useState(null);

  // ----------------------------------------------------
  // Data Fetching
  // ----------------------------------------------------
  const fetchSites = useCallback(async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) setRefreshing(true);
      setError(null);
      const data = await getSites();
      setSites(data.sites || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load sites');
    } finally {
      setLoading(false);
      if (isManualRefresh) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchSites();
    const interval = setInterval(() => fetchSites(), 30000);
    return () => clearInterval(interval);
  }, [fetchSites]);

  // ----------------------------------------------------
  // Actions
  // ----------------------------------------------------
  const handleToggle = async (id) => {
    try {
      const data = await toggleSite(id);
      setSites(prev => prev.map(s => s.id === id ? data.site : s));
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to update monitor state');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteSite(id);
      setSites(prev => prev.filter(s => s.id !== id));
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to delete site');
    }
  };

  const handlePingNow = async (id) => {
    try {
      const data = await pingSiteNow(id);
      if (data.site) {
        setSites(prev => prev.map(s => (s.id === id || s._id === id) ? { ...s, ...data.site } : s));
      } else if (data.ping || data.result) {
        const pingStatus = data.ping?.status || data.result?.status;
        const pingAt = data.ping?.created_at || new Date().toISOString();
        setSites(prev => prev.map(s => (s.id === id || s._id === id) ? {
          ...s,
          last_status: pingStatus,
          last_ping_at: pingAt,
        } : s));
      }
      setError(null);
    } catch (err) {
      console.error('Ping-now failed:', err);
      const message = err.response?.data?.error || err.data?.error || err.message || 'Ping-now failed';
      setError(typeof message === 'string' ? message : JSON.stringify(message));
    }
  };

  const handleOpenAdd = () => {
    setEditingSite(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (site) => {
    setEditingSite(site);
    setIsFormOpen(true);
  };

  const handleCreateOrUpdate = async (payload) => {
    try {
      if (editingSite) {
        const res = await updateSite(editingSite.id, payload);
        const saved = res.site || res;
        setSites(prev => prev.map(s => s.id === saved.id ? saved : s));
        setError(null);
        return saved;
      } else {
        const res = await createSite({ ...payload, auto_verify: true });
        const saved = res.site || res;
        setSites(prev => [saved, ...prev]);
        setError(null);
        return saved;
      }
    } catch (err) {
      console.error('Failed to create or update site:', err);
      setError(err.message || 'Failed to save site');
      throw err;
    }
  };

  const handleVerify = async (siteOrId) => {
    const id = typeof siteOrId === 'object' && siteOrId !== null
      ? (siteOrId.id || siteOrId._id)
      : siteOrId;

    if (!id) throw new Error('Site ID is missing');

    const res = await verifySite(id);
    const verifiedSite = res.site || res;
    setSites(prev => prev.map(s => {
      if (s.id === id || s._id === id || (verifiedSite.id && s.id === verifiedSite.id)) {
        return {
          ...s,
          ...verifiedSite,
          verified: 1,
          last_status: verifiedSite.last_status || 200,
          status: 'online',
        };
      }
      return s;
    }));
    setError(null);
    return verifiedSite;
  };

  // ----------------------------------------------------
  // KPI Strip Metrics Calculations
  // ----------------------------------------------------
  const totalSites = sites.length;
  const verifiedCount = sites.filter(s => s.verified).length;
  const unverifiedCount = sites.filter(s => !s.verified).length;
  const downSites = sites.filter(s => s.verified && s.active && s.last_status && (s.last_status < 200 || s.last_status >= 400));
  const downCount = downSites.length;
  const upCount = sites.filter(s => s.verified && s.active && s.last_status >= 200 && s.last_status < 400).length;

  // Total pings check across all sites
  const totalPings = sites.reduce((sum, s) => sum + (s.recent_pings ? s.recent_pings.length : 0), 0);
  const hasPingData = totalPings > 0;

  // Average response time across all recorded recent pings
  const allLatencies = sites.flatMap(s => (s.recent_pings || []).map(p => p.response_ms)).filter(n => typeof n === 'number' && n > 0);
  const avgResponseTime = allLatencies.length > 0 ? Math.round(allLatencies.reduce((a, b) => a + b, 0) / allLatencies.length) : null;

  // 24h Global Uptime calculation across verified active monitors
  const activeMonitors = sites.filter(s => s.verified && s.active);
  const avgUptime = (hasPingData && activeMonitors.length > 0)
    ? (activeMonitors.reduce((acc, s) => acc + (s.uptime_24h !== undefined ? Number(s.uptime_24h) : 100), 0) / activeMonitors.length).toFixed(1)
    : null;

  return (
    <div className="min-h-[calc(100vh-72px)] p-4 sm:p-6 lg:p-8 transition-colors duration-150">
      <Helmet>
        <title>Dashboard - Sleepnot</title>
      </Helmet>

      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Top Header & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#DCEBE2] dark:border-slate-800">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tracking-normal flex items-center gap-3">
              Monitored Sites
              <span className="text-xs font-mono font-medium px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-[#DCEBE2] dark:border-slate-700/60 shadow-sm">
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
              className="p-2.5 bg-white dark:bg-slate-900 hover:bg-[#EAF5EE] dark:hover:bg-slate-800 border border-[#DCEBE2] dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none transition flex items-center gap-1.5 text-xs font-medium cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Refresh status"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-600 dark:text-emerald-400' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              onClick={handleOpenAdd}
              disabled={totalSites >= 5}
              aria-label="Add site"
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl shadow-sm shadow-emerald-600/25 transition flex items-center gap-2 text-sm font-medium cursor-pointer active:scale-[0.98] disabled:cursor-not-allowed"
            >
              <span>Add site</span>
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

        {/* 4-Column Summary KPI Strip (Sentence case labels, 13px muted, no corner decorative icons) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI 1: Active monitors */}
          <div className="bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 p-5 rounded-2xl shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-slate-500 dark:text-slate-400 font-medium">Active monitors</span>
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1.5">
                {totalSites} <span className="text-sm font-normal text-slate-400 dark:text-slate-500">/ 5 slots</span>
              </div>
            </div>
            <div className="mt-4">
              <div className="w-full bg-[#EAF5EE] dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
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

          {/* KPI 2: System status (Neutral unverified count, real ping failures only as down) */}
          <div className="bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 p-5 rounded-2xl shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-slate-500 dark:text-slate-400 font-medium">System status</span>
              </div>
              <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1.5 truncate">
                {totalSites === 0 ? (
                  <span className="text-slate-400 dark:text-slate-500 font-normal text-lg">No monitors</span>
                ) : downCount > 0 ? (
                  <span className="text-rose-600 dark:text-rose-400 text-lg sm:text-xl font-semibold">
                    {upCount} operational · {downCount} down
                  </span>
                ) : unverifiedCount > 0 && verifiedCount === 0 ? (
                  <span className="text-slate-700 dark:text-slate-300 text-base sm:text-lg font-medium">
                    {unverifiedCount === 1 ? '1 awaiting verification' : `${unverifiedCount} awaiting verification`}
                  </span>
                ) : (
                  <span className="text-emerald-600 dark:text-emerald-400 text-lg sm:text-xl font-semibold">
                    All operational
                  </span>
                )}
              </div>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-4 flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${downCount > 0 ? 'bg-rose-500' : 'bg-emerald-500'}`} />
              <span>{downCount > 0 ? `${downCount} monitor outage detected` : 'Cron Keep-Alive Engine Active'}</span>
            </div>
          </div>

          {/* KPI 3: Avg latency */}
          <div className="bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 p-5 rounded-2xl shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-slate-500 dark:text-slate-400 font-medium">Avg latency</span>
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1.5">
                {avgResponseTime !== null ? `${avgResponseTime} ms` : '--'}
              </div>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-4">
              {allLatencies.length > 0 ? `Across ${allLatencies.length} recent ping sample${allLatencies.length === 1 ? '' : 's'}` : 'Awaiting ping telemetry'}
            </div>
          </div>

          {/* KPI 4: Uptime (24h) */}
          <div className="bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 p-5 rounded-2xl shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-slate-500 dark:text-slate-400 font-medium">Uptime (24h)</span>
              </div>
              <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1.5">
                {avgUptime !== null ? `${avgUptime}%` : 'No data yet'}
              </div>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-4">
              {hasPingData && verifiedCount > 0 ? `${verifiedCount} verified site${verifiedCount === 1 ? '' : 's'} tracked` : 'Awaiting first ping telemetry'}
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
          <div className="bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-3xl p-6 sm:p-10 lg:p-12 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left Column: Headline & CTA */}
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                  <Zap className="w-3.5 h-3.5" /> Keep-Alive Monitoring Engine Ready
                </div>
                
                <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tracking-normal leading-snug">
                  Keep your free-tier deployments alive 24/7 without cold starts
                </h2>
                
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                  Free hosting tiers (Render, Koyeb, Railway) put inactive apps to sleep after 15 minutes of inactivity, causing frustrating 50-second cold starts when portfolio visitors or recruiters view your demos. Sleepnot pings them automatically on schedule so they stay instant.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <button
                    onClick={handleOpenAdd}
                    aria-label="Add your first site"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white rounded-xl text-sm font-medium shadow-sm shadow-emerald-600/25 transition cursor-pointer"
                  >
                    <span>Add your first site</span>
                  </button>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Takes under 2 minutes · 5 free slots included · <a href="/faq" target="_blank" rel="noreferrer" className="text-emerald-600 dark:text-emerald-400 underline font-medium">Need help?</a>
                  </span>
                </div>
              </div>

              {/* Right Column: 3-Step Quickstart Preview */}
              <div className="lg:col-span-5 bg-[#F3F9F5] dark:bg-slate-950/70 p-6 rounded-2xl border border-[#DCEBE2] dark:border-slate-800/80 space-y-4">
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
        existingSites={sites}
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
