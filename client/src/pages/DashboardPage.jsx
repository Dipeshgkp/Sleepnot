import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import SiteCard from '../components/SiteCard';
import SiteFormModal from './SiteFormModal';
import VerificationModal from '../components/VerificationModal';
import Container from '../components/ui/Container';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { useToast } from '../context/ToastContext';
import { Plus, RefreshCw, AlertCircle, Activity, Globe } from 'lucide-react';

export default function DashboardPage() {
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSite, setEditingSite] = useState(null);
  const [verifyingSite, setVerifyingSite] = useState(null);
  const [siteToDelete, setSiteToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isVerificationGuideOpen, setIsVerificationGuideOpen] = useState(false);

  const toast = useToast();

  const fetchSites = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setRefreshing(true);
    try {
      const data = await api.getSites();
      setSites(data.sites || []);
      setError('');
      if (showRefreshIndicator && toast?.success) {
        toast.success('Sites refreshed');
      }
    } catch (err) {
      setError(err.message || 'Failed to load sites');
      if (toast?.error) {
        toast.error('Failed to load sites');
      }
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
      if (toast?.success) toast.success('Site updated successfully');
    } else {
      const result = await api.createSite(siteData);
      if (toast?.success) toast.success('Site added');
      // Prompt user to verify ownership immediately
      if (result.site && !result.site.verified) {
        setVerifyingSite(result.site);
      }
    }
    await fetchSites();
  };

  const handleToggle = async (siteId) => {
    try {
      await api.toggleSite(siteId);
      if (toast?.info) toast.info('Status updated');
      await fetchSites();
    } catch (err) {
      if (toast?.error) toast.error(err.message || 'Failed to toggle status');
    }
  };

  const confirmDelete = async () => {
    if (!siteToDelete) return;
    setIsDeleting(true);
    try {
      await api.deleteSite(siteToDelete.id);
      if (toast?.success) toast.success(`"${siteToDelete.name}" deleted`);
      setSiteToDelete(null);
      await fetchSites();
    } catch (err) {
      if (toast?.error) toast.error(err.message || 'Failed to delete site');
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePingNow = async (siteId) => {
    try {
      const res = await api.pingNow(siteId);
      if (toast?.success) {
        toast.success(`Ping returned HTTP ${res?.ping?.statusCode || 200}`);
      }
      await fetchSites();
    } catch (err) {
      if (toast?.error) toast.error(err.message || 'Ping failed');
    }
  };

  const handleVerify = async (siteId) => {
    try {
      await api.verifySite(siteId);
      if (toast?.success) toast.success('Site ownership verified!');
      await fetchSites();
    } catch (err) {
      throw err;
    }
  };

  const handleOpenEdit = (site) => {
    setEditingSite(site);
    setIsFormOpen(true);
  };

  const handleOpenAdd = () => {
    setEditingSite(null);
    setIsFormOpen(true);
  };

  // Metrics Calculations
  const totalSites = sites.length;
  const verifiedSites = sites.filter((s) => s.verified);
  const upCount = sites.filter((s) => s.verified && s.active && s.last_status >= 200 && s.last_status < 400).length;
  const issuesCount = sites.filter((s) => !s.verified || !s.active || (s.last_status && (s.last_status < 200 || s.last_status >= 400))).length;

  const allLatencies = sites
    .flatMap((s) => (s.recent_pings || []).map((p) => p.response_ms))
    .filter((n) => typeof n === 'number' && n > 0);
  const avgResponseTime = allLatencies.length > 0
    ? Math.round(allLatencies.reduce((a, b) => a + b, 0) / allLatencies.length)
    : null;

  const activeMonitors = sites.filter((s) => s.verified && s.active);
  const avgUptime = activeMonitors.length > 0
    ? (activeMonitors.reduce((acc, s) => acc + (s.uptime_24h !== undefined ? Number(s.uptime_24h) : 100), 0) / activeMonitors.length).toFixed(1)
    : (sites.length > 0 ? '100.0' : null);

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[var(--bg)] text-[var(--text)] py-8 transition-colors duration-150">
      <Container>
        {/* Page Header */}
        <div className="flex items-center justify-between pb-6 border-b border-[var(--border)] mb-6">
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl font-semibold text-[var(--text)]">Sites</h1>
            <span className="text-xs text-[var(--text-muted)] font-normal">
              {totalSites} of 5
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => fetchSites(true)}
              disabled={refreshing}
              aria-label="Refresh status"
              title="Refresh status"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-500' : ''}`} />
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenAdd}
              disabled={totalSites >= 5}
            >
              <Plus className="w-4 h-4" />
              <span>Add site</span>
            </Button>
          </div>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="p-4 mb-6 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-500 text-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => fetchSites(true)}>
              Retry
            </Button>
          </div>
        )}

        {/* 4-Stat Summary Strip (only when sites > 0) */}
        {!loading && sites.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-left">
              <p className="text-xs text-[var(--text-muted)] mb-1">Monitored</p>
              <p className="text-xl font-semibold text-[var(--text)]">
                {totalSites} <span className="text-xs font-normal text-[var(--text-muted)]">/ 5</span>
              </p>
            </div>

            <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-left">
              <p className="text-xs text-[var(--text-muted)] mb-1">Operational</p>
              <p className="text-xl font-semibold text-[var(--text)]">
                {upCount} <span className="text-xs font-normal text-[var(--text-muted)]">of {totalSites}</span>
              </p>
            </div>

            <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-left">
              <p className="text-xs text-[var(--text-muted)] mb-1">Avg response</p>
              <p className="text-xl font-semibold text-[var(--text)]">
                {avgResponseTime !== null ? `${avgResponseTime} ms` : '--'}
              </p>
            </div>

            <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-left">
              <p className="text-xs text-[var(--text-muted)] mb-1">24h Uptime</p>
              <p className="text-xl font-semibold text-emerald-500">
                {avgUptime !== null ? `${avgUptime}%` : '--'}
              </p>
            </div>
          </div>
        )}

        {/* Loading Skeletons */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 animate-pulse"
              >
                <div className="h-4 bg-[var(--surface-hover)] rounded w-1/2" />
                <div className="h-3 bg-[var(--surface-hover)] rounded w-3/4" />
                <div className="h-20 bg-[var(--surface-hover)] rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && sites.length === 0 && (
          <div className="py-20 px-4 text-center rounded-xl border border-[var(--border)] bg-[var(--surface)] max-w-lg mx-auto">
            <Activity className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-3" strokeWidth={1.5} />
            <h2 className="text-base font-semibold text-[var(--text)] mb-1">No sites yet</h2>
            <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto mb-6">
              Add a site to start keeping it awake and monitoring its uptime.
            </p>
            <div className="flex flex-col items-center gap-3">
              <Button variant="primary" size="md" onClick={handleOpenAdd}>
                <Plus className="w-4 h-4" />
                <span>Add your first site</span>
              </Button>
              <button
                onClick={() => setIsVerificationGuideOpen(true)}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text)] transition-colors underline underline-offset-4"
              >
                How verification works
              </button>
            </div>
          </div>
        )}

        {/* Sites Grid */}
        {!loading && sites.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sites.map((site) => (
              <SiteCard
                key={site.id}
                site={site}
                onToggle={handleToggle}
                onDeleteRequest={(s) => setSiteToDelete(s)}
                onEdit={handleOpenEdit}
                onOpenVerify={(s) => setVerifyingSite(s)}
                onPingNow={handlePingNow}
              />
            ))}
          </div>
        )}
      </Container>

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

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!siteToDelete}
        onClose={() => setSiteToDelete(null)}
        title="Delete site"
      >
        <div className="space-y-4 text-left">
          <p className="text-sm text-[var(--text-muted)]">
            Are you sure you want to delete <strong className="text-[var(--text)]">{siteToDelete?.name}</strong>? All ping logs and schedule configuration will be permanently removed.
          </p>
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setSiteToDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={isDeleting}
              onClick={confirmDelete}
            >
              {isDeleting ? 'Deleting...' : 'Delete site'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Verification Explanation Guide Modal */}
      <Modal
        isOpen={isVerificationGuideOpen}
        onClose={() => setIsVerificationGuideOpen(false)}
        title="How verification works"
      >
        <div className="space-y-4 text-left text-xs text-[var(--text-muted)] leading-relaxed">
          <p>
            To prevent abuse and keep our pinging service safe, Sleepnot requires you to verify ownership of every URL you monitor.
          </p>
          <div className="space-y-2">
            <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--surface-hover)]">
              <strong className="text-[var(--text)] block mb-1">1. Add your URL</strong>
              Provide your public deployment URL (e.g. Render, Koyeb, Railway).
            </div>
            <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--surface-hover)]">
              <strong className="text-[var(--text)] block mb-1">2. Add verification route</strong>
              Add a lightweight <code className="font-mono text-emerald-500">/sleepnot-verify</code> endpoint that returns your unique token.
            </div>
            <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--surface-hover)]">
              <strong className="text-[var(--text)] block mb-1">3. Automated keep-alive</strong>
              Once verified, Sleepnot pings your app on schedule so it never goes into cold sleep.
            </div>
          </div>
          <div className="pt-2 flex justify-end">
            <Button variant="primary" size="sm" onClick={() => setIsVerificationGuideOpen(false)}>
              Got it
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
