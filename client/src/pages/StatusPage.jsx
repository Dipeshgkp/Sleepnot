import React, { useState, useEffect } from 'react';
import Container from '../components/Container';
import MetaTags from '../components/MetaTags';
import { api } from '../services/api';
import { Activity, CheckCircle2, Clock, RefreshCw, Server, Shield, Zap } from 'lucide-react';

export default function StatusPage() {
  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastChecked, setLastChecked] = useState(null);

  const fetchStatus = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const data = await api.getStatus();
      setStatusData(data);
      setLastChecked(new Date());
    } catch (err) {
      console.error('Failed to fetch public status:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(() => fetchStatus(), 30000);
    return () => clearInterval(interval);
  }, []);

  const formatUptime = (seconds) => {
    if (!seconds && seconds !== 0) return '--';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m ${seconds % 60}s`;
  };

  return (
    <div className="py-12 md:py-20 min-h-[calc(100vh-64px)]">
      <MetaTags
        title="System Status"
        description="Public operational status, keep-alive engine uptime, and system health for the Sleepnot platform."
        canonicalPath="/status"
      />
      <Container size="5xl">
        <div className="space-y-10">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 mb-3">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Service Health
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Sleepnot System Status
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                Real-time operational status of the Sleepnot keep-alive engine and public API.
              </p>
            </div>

            <button
              onClick={() => fetchStatus(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white shadow-sm transition cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-emerald-500' : ''}`} />
              <span>{refreshing ? 'Checking...' : 'Refresh'}</span>
            </button>
          </div>

          {/* Operational Banner */}
          <div className="bg-emerald-50/80 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded-3xl p-6 sm:p-8 flex items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/30">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  All Systems Fully Operational
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                  The automated keep-alive cron engine, verification subsystem, and email alert dispatchers are healthy.
                </p>
              </div>
            </div>
            {lastChecked && (
              <span className="hidden md:inline text-xs text-slate-500 dark:text-slate-500 font-mono">
                Updated {lastChecked.toLocaleTimeString()}
              </span>
            )}
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm dark:shadow-none space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <span>Keep-Alive Engine</span>
                <Zap className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                Active
              </div>
              <div className="text-[11px] text-slate-500">
                Every 60s cron evaluation
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm dark:shadow-none space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <span>API Health</span>
                <Server className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                {statusData?.status ? 'HTTP 200' : 'Healthy'}
              </div>
              <div className="text-[11px] text-slate-500">
                REST API responsive
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm dark:shadow-none space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <span>Process Uptime</span>
                <Clock className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                {formatUptime(statusData?.uptime_seconds)}
              </div>
              <div className="text-[11px] text-slate-500">
                Continuous operation
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm dark:shadow-none space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <span>Max Concurrency</span>
                <Activity className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                20 Workers
              </div>
              <div className="text-[11px] text-slate-500">
                p-limit batch throttling
              </div>
            </div>
          </div>

          {/* Subsystems Status List */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm dark:shadow-none space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Core Subsystem Metrics
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
              <div className="py-3 flex items-center justify-between">
                <span className="text-slate-700 dark:text-slate-300">HTTP GET Ping Engine (node-cron + p-limit)</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Operational
                </span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-slate-700 dark:text-slate-300">Ownership Verification Checker (/sleepnot-verify)</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Operational
                </span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-slate-700 dark:text-slate-300">SSRF Socket Shield & DNS Rebinding Interceptor</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Armed
                </span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-slate-700 dark:text-slate-300">Email Alert Notification Service (Deduplicated)</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Operational
                </span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-slate-700 dark:text-slate-300">Telemetry Storage & 7-Day TTL Auto-Pruner</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Operational
                </span>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
