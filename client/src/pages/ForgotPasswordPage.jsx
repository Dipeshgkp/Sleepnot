import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import SleepnotLogo from '../components/SleepnotLogo';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { api } from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await api.forgotPassword(email);
      setSubmitted(true);
    } catch (err) {
      setError(err.message || 'Failed to request password reset. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-4 bg-[var(--bg)] text-[var(--text)] transition-colors duration-150">
      <div className="w-full max-w-[400px] bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="flex justify-center mb-3">
            <SleepnotLogo iconOnly height={32} />
          </div>
          <h1 className="text-xl font-semibold text-[var(--text)]">Reset password</h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Enter your email and we'll send a secure password reset link
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-500 text-xs flex items-start gap-2 text-left">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="leading-snug">{error}</div>
          </div>
        )}

        {submitted ? (
          <div className="space-y-4 text-left">
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-xs leading-relaxed">
              <div className="flex items-center gap-2 text-emerald-500 font-semibold mb-1">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Reset link dispatched</span>
              </div>
              <p className="text-[var(--text-muted)]">
                If an account with that email exists, a password reset link has been sent. Please check your inbox and spam folder. Link expires in 1 hour.
              </p>
            </div>

            <div className="pt-2 text-center">
              <Link to="/login">
                <Button variant="secondary" size="md" className="w-full">
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to sign in</span>
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            <Input
              label="Account email"
              type="email"
              required
              autoComplete="email"
              placeholder="student@university.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              icon={Mail}
            />

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full mt-2"
              disabled={loading}
            >
              {loading ? 'Sending link...' : 'Send reset link'}
            </Button>

            <div className="text-center pt-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to sign in</span>
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
