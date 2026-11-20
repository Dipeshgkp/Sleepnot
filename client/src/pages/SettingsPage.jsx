import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Container from '../components/Container';
import MetaTags from '../components/MetaTags';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  KeyRound,
  Bell,
  Download,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [pwdError, setPwdError] = useState('');

  // Notification state
  const [emailAlerts, setEmailAlerts] = useState(
    user?.alert_preferences?.downRecoveryEmails ?? true
  );
  const [alertLoading, setAlertLoading] = useState(false);
  const [alertSuccess, setAlertSuccess] = useState('');
  const [alertError, setAlertError] = useState('');

  // Keep toggle state in sync when user loads or updates
  useEffect(() => {
    if (user?.alert_preferences?.downRecoveryEmails !== undefined) {
      setEmailAlerts(user.alert_preferences.downRecoveryEmails);
    }
  }, [user]);

  // Export state
  const [exportLoading, setExportLoading] = useState(false);
  const [exportError, setExportError] = useState('');

  // Account deletion state
  const [delPassword, setDelPassword] = useState('');
  const [delConfirmText, setDelConfirmText] = useState('');
  const [delLoading, setDelLoading] = useState(false);
  const [delError, setDelError] = useState('');

  // Handle password update
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');

    if (newPassword.length < 8) {
      setPwdError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('New passwords do not match.');
      return;
    }

    setPwdLoading(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setPwdSuccess('Your password has been changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwdError(err.message || 'Failed to update password.');
    } finally {
      setPwdLoading(false);
    }
  };

  // Handle notification toggle
  const handleToggleAlerts = async () => {
    const nextVal = !emailAlerts;
    setEmailAlerts(nextVal);
    setAlertError('');
    setAlertSuccess('');
    setAlertLoading(true);

    try {
      await api.updateAlertPreferences(nextVal);
      setAlertSuccess(
        nextVal
          ? 'Email notifications enabled for downtime and recovery alerts.'
          : 'Email notifications paused. You will not receive down/recovery emails.'
      );
    } catch (err) {
      setEmailAlerts(!nextVal); // revert
      setAlertError(err.message || 'Failed to update alert preference.');
    } finally {
      setAlertLoading(false);
    }
  };

  // Handle JSON export
  const handleExportData = async () => {
    setExportError('');
    setExportLoading(true);
    try {
      const data = await api.exportUserData();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sleepnot-data-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(err.message || 'Failed to generate data export.');
    } finally {
      setExportLoading(false);
    }
  };

  // Handle account deletion
  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDelError('');

    if (delConfirmText !== 'DELETE') {
      setDelError('Please type DELETE in all caps to confirm account removal.');
      return;
    }

    if (!delPassword) {
      setDelError('Password is required to permanently delete your account.');
      return;
    }

    setDelLoading(true);
    try {
      await api.deleteAccount(delPassword, delConfirmText);
      await logout();
      navigate('/');
    } catch (err) {
      setDelError(err.message || 'Failed to delete account. Please verify your password.');
      setDelLoading(false);
    }
  };

  return (
    <div className="py-10 md:py-16 min-h-[calc(100vh-72px)] transition-colors duration-150">
      <MetaTags
        title="Account Settings"
        description="Manage your Sleepnot account password, email notification preferences, export your data, or delete your account."
        canonicalPath="/settings"
        noindex={true}
      />
      <Container size="5xl">
        <div className="space-y-10">
          {/* Header */}
          <div className="border-b border-[#DCEBE2] dark:border-slate-800 pb-6">
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tracking-normal">
              Account & Data Settings
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Signed in as <span className="font-mono font-medium text-slate-800 dark:text-slate-200">{user?.email}</span>
            </p>
          </div>

          {/* Section 1: Email Alert Preferences */}
          <div className="bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    Email Notification Preferences
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                  Receive automated emails when a monitored site fails 3 consecutive keep-alive pings, and recovery notices once restored.
                </p>
              </div>

              {/* Toggle Switch */}
              <button
                type="button"
                role="switch"
                aria-checked={emailAlerts}
                disabled={alertLoading}
                onClick={handleToggleAlerts}
                className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors duration-200 shrink-0 ${
                  emailAlerts ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                    emailAlerts ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {alertSuccess && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-xl text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{alertSuccess}</span>
              </div>
            )}
            {alertError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-xl text-rose-700 dark:text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{alertError}</span>
              </div>
            )}
          </div>

          {/* Section 2: Change Password */}
          <div className="bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none space-y-6">
            <div className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Change Password
              </h2>
            </div>

            {pwdSuccess && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-xl text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{pwdSuccess}</span>
              </div>
            )}
            {pwdError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-xl text-rose-700 dark:text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{pwdError}</span>
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4 max-w-xl">
              <div>
                <label htmlFor="current-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    id="current-password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-[#DCEBE2] dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent(!showCurrent)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="new-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    New Password (min 8 chars)
                  </label>
                  <div className="relative">
                    <input
                      type={showNew ? 'text' : 'password'}
                      id="new-password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-[#DCEBE2] dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew(!showNew)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="confirm-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    id="confirm-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-[#DCEBE2] dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={pwdLoading}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-50"
              >
                {pwdLoading ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          </div>

          {/* Section 3: Data Export (DPDP & GDPR Compliance) */}
          <div className="bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,60,35,0.05)] dark:shadow-none space-y-4">
            <div className="flex items-center gap-2">
              <Download className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Export Your Data
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              Under India's DPDP Act 2023 and GDPR data portability rights, you can download a complete copy of your personal account records, configured monitored sites, and recent ping telemetry in JSON format.
            </p>

            {exportError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-xl text-rose-700 dark:text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{exportError}</span>
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={handleExportData}
                disabled={exportLoading}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-[#EAF5EE] dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-[#CFE3D6] dark:border-slate-700 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{exportLoading ? 'Generating Export...' : 'Download JSON Export'}</span>
              </button>
            </div>
          </div>

          {/* Section 4: Danger Zone - Delete Account */}
          <div className="bg-rose-50/50 dark:bg-rose-950/10 border border-rose-200 dark:border-rose-900/40 rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <Trash2 className="w-5 h-5" />
              <h2 className="text-base sm:text-lg font-bold">
                Danger Zone: Delete Account
              </h2>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              Permanently delete your Sleepnot account and all associated data. This action removes your user profile, all monitored sites, verification tokens, and ping telemetry history immediately and cannot be undone.
            </p>

            {delError && (
              <div className="p-3 bg-rose-100 dark:bg-rose-900/30 border border-rose-300 dark:border-rose-800 rounded-xl text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{delError}</span>
              </div>
            )}

            <form onSubmit={handleDeleteAccount} className="space-y-4 max-w-xl">
              <div>
                <label htmlFor="del-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Confirm Your Password
                </label>
                <input
                  type="password"
                  id="del-password"
                  required
                  value={delPassword}
                  onChange={(e) => setDelPassword(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500 transition"
                />
              </div>

              <div>
                <label htmlFor="del-confirm" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Type <span className="font-mono text-rose-600 dark:text-rose-400">DELETE</span> to confirm
                </label>
                <input
                  type="text"
                  id="del-confirm"
                  required
                  placeholder="DELETE"
                  value={delConfirmText}
                  onChange={(e) => setDelConfirmText(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500 transition font-mono"
                />
              </div>

              <button
                type="submit"
                disabled={delLoading || delConfirmText !== 'DELETE'}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer disabled:cursor-not-allowed"
              >
                {delLoading ? 'Deleting Account...' : 'Permanently Delete My Account'}
              </button>
            </form>
          </div>
        </div>
      </Container>
    </div>
  );
}
