import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import SiteCard from '../components/SiteCard';
import SiteFormModal from './SiteFormModal';
import VerificationModal from '../components/VerificationModal';
import { Plus, RefreshCw, AlertCircle, Zap, Shield, CheckCircle2, Clock } from 'lucide-react';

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
      // If newly created, prompt user to verify ownership immediately!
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

  // Stats calculation
  const totalSites = sites.length;
  const verifiedCount = sites.filter(s => s.verified).length;
  const upCount = sites.filter(s => s.verified && s.active && s.last_status >= 200 && s.last_status < 400).length;

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 transition-colors duration-150">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-900">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
              Monitored Sites
              <span className="text-xs font-mono font-medium px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700/60">
                {totalSites} / 5 slots used
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Active keep-alive pings running automatically every 5–14 minutes
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => fetchSites(true)}
              disabled={refreshing}
              className="p-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl shadow-sm dark:shadow-none transition flex items-center gap-1.5 text-xs font-medium"
              title="Refresh status"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-600 dark:text-emerald-400' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              onClick={handleOpenAdd}
              disabled={totalSites >= 5}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl shadow-lg shadow-emerald-600/25 transition flex items-center gap-2 text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Add Site</span>
            </button>
          </div>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="p-4 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-2xl text-rose-700 dark:text-rose-300 text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Status Metrics Bar */}
        {totalSites > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 p-3.5 rounded-xl shadow-sm dark:shadow-none">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-medium">Monitored</div>
              <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">{totalSites} / 5</div>
            </div>
            <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 p-3.5 rounded-xl shadow-sm dark:shadow-none">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-medium">Online (Healthy)</div>
              <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{upCount}</div>
            </div>
            <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 p-3.5 rounded-xl shadow-sm dark:shadow-none">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-medium">Verified</div>
              <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{verifiedCount}</div>
            </div>
            <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 p-3.5 rounded-xl shadow-sm dark:shadow-none">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-medium">Cron Engine</div>
              <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                Active
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="py-20 flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 gap-3">
            <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm">Loading your monitored sites...</span>
          </div>
        )}

        {/* Empty State */}
        {!loading && sites.length === 0 && (
          <div className="py-20 text-center bg-white dark:bg-slate-900/30 border border-dashed border-slate-300 dark:border-slate-800 rounded-3xl p-8 max-w-xl mx-auto shadow-sm dark:shadow-none">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-600/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">No Monitored Sites Yet</h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
              Add your deployed backend on Render, Koyeb, or Railway. Sleepnot will automatically ping it before it enters sleep mode!
            </p>
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-emerald-600/25 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add Your First Site</span>
            </button>
          </div>
        )}

        {/* Sites Grid */}
        {!loading && sites.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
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
