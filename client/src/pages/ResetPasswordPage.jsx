import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle2, AlertCircle, Lock, ArrowLeft } from 'lucide-react';
import SleepnotLogo from '../components/SleepnotLogo';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { api } from '../services/api';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await api.resetPassword(token, password);
      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      setError(err.message || 'Failed to reset password. The link may be invalid or expired.');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-4 bg-[var(--bg)] text-[var(--text)] transition-colors duration-150">
        <div className="w-full max-w-[400px] bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 sm:p-8 shadow-sm text-center">
          <div className="flex justify-center mb-4">
            <SleepnotLogo iconOnly height={32} />
          </div>
          <h1 className="text-xl font-semibold text-[var(--text)]">Invalid Reset Link</h1>
          <p className="text-xs text-[var(--text-muted)] mt-2 mb-6">
            No password reset token was provided in the URL. Please request a new password reset link.
          </p>
          <Link to="/forgot-password">
            <Button variant="primary" size="md" className="w-full">
              Request New Reset Link
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-4 bg-[var(--bg)] text-[var(--text)] transition-colors duration-150">
      <div className="w-full max-w-[400px] bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="flex justify-center mb-3">
            <SleepnotLogo iconOnly height={32} />
          </div>
          <h1 className="text-xl font-semibold text-[var(--text)]">Create new password</h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Must be at least 8 characters. All existing sessions will be signed out.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-500 text-xs flex items-start gap-2 text-left">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="leading-snug">{error}</div>
          </div>
        )}

        {success ? (
          <div className="space-y-4 text-left">
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-xs leading-relaxed">
              <div className="flex items-center gap-2 text-emerald-500 font-semibold mb-1">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Password reset successful!</span>
              </div>
              <p className="text-[var(--text-muted)]">
                Your password has been updated. Redirecting you to sign in...
              </p>
            </div>

            <div className="pt-2 text-center">
              <Link to="/login">
                <Button variant="secondary" size="md" className="w-full">
                  <ArrowLeft className="w-4 h-4" />
                  <span>Go to sign in now</span>
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            <div>
              <label className="block text-xs font-medium text-[var(--text)] mb-1.5">
                New password (min. 8 characters)
              </label>
              <Input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                icon={Lock}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="p-1 hover:text-[var(--text)] transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text)] mb-1.5">
                Confirm new password
              </label>
              <Input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                icon={Lock}
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full mt-2"
              disabled={loading}
            >
              {loading ? 'Updating password...' : 'Update password'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
