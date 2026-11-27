'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, MailCheck } from 'lucide-react';
import { adminFetch } from '@/lib/adminApi';
import { clearAdminSession } from '@/components/admin/AdminShell';

const INPUT_CLASS = "w-full px-4 py-2.5 border border-white/10 rounded-md text-sm text-white placeholder-frost-500/60 focus:outline-none focus:ring-2 focus:ring-neon-500 focus:border-transparent bg-white/5 font-inter";
const LABEL_CLASS = "block text-xs font-medium text-frost-500 mb-1.5 uppercase tracking-wider font-inter";
const SUBMIT_CLASS = "w-full py-3 bg-neon-700 hover:bg-neon-800 disabled:opacity-60 text-white font-semibold rounded-md transition-colors font-inter flex items-center justify-center gap-2";
const LINK_CLASS = "text-sm text-frost-500 hover:text-white underline underline-offset-2 font-inter";

function errorFor(res, fallback) {
  if (res.status === 429) return 'Too many attempts. Please wait a minute and try again.';
  return fallback;
}

// Two steps: email first, then either the password or — for someone who has been
// given access but hasn't set a password yet — an emailed link to create one.
export default function AdminLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState('identify'); // identify | password | check_email | reset_sent
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const run = async (fn) => {
    setError('');
    setSubmitting(true);
    try {
      await fn();
    } catch {
      setError("Couldn't reach the server. Please try again — it can take up to a minute to wake up.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleIdentify = (e) => {
    e.preventDefault();
    run(async () => {
      const res = await adminFetch('/admin/login/start', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      if (!res.ok) { setError(errorFor(res, 'Something went wrong. Please try again.')); return; }
      const { next } = await res.json();
      setStep(next === 'check_email' ? 'check_email' : 'password');
    });
  };

  const handlePassword = (e) => {
    e.preventDefault();
    run(async () => {
      const res = await adminFetch('/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username: identifier.trim(), password }),
      });
      if (!res.ok) { setError(errorFor(res, 'Incorrect email or password.')); return; }
      clearAdminSession();
      router.push('/admin');
    });
  };

  const handleForgot = () => {
    run(async () => {
      const res = await adminFetch('/admin/password-link', {
        method: 'POST',
        body: JSON.stringify({ email: identifier.trim() }),
      });
      if (!res.ok) { setError(errorFor(res, 'Something went wrong. Please try again.')); return; }
      setStep('reset_sent');
    });
  };

  const startOver = () => {
    setStep('identify');
    setPassword('');
    setError('');
  };

  const isEmail = identifier.includes('@');

  return (
    <div className="min-h-screen bg-frost-900 flex items-center justify-center px-4">
      <div className="bg-white/5 border border-white/10 rounded-xl p-8 max-w-sm w-full" data-testid="admin-login-form">
        <h1 className="font-fraunces text-2xl text-white mb-1">Admin login</h1>

        {step === 'identify' && (
          <form onSubmit={handleIdentify} className="space-y-4">
            <p className="text-frost-500 text-sm font-inter mb-4">Sign in to view enquiries and prospects.</p>
            <div>
              <label htmlFor="admin-identifier" className={LABEL_CLASS}>Email</label>
              <input
                id="admin-identifier"
                required
                autoFocus
                autoComplete="username"
                placeholder="you@iaquatic.com"
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                className={INPUT_CLASS}
                data-testid="admin-input-username"
              />
            </div>
            {error && <p className="text-sm text-red-400 font-inter" role="alert">{error}</p>}
            <button type="submit" disabled={submitting} className={SUBMIT_CLASS} data-testid="admin-login-continue">
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting ? 'Checking...' : 'Continue'}
            </button>
          </form>
        )}

        {step === 'password' && (
          <form onSubmit={handlePassword} className="space-y-4">
            <p className="text-frost-500 text-sm font-inter mb-4">
              Signing in as <span className="text-white">{identifier.trim()}</span>{' '}
              <button type="button" onClick={startOver} className={LINK_CLASS}>Change</button>
            </p>
            {/* Hidden username field so password managers save the right pair. */}
            <input type="text" autoComplete="username" value={identifier.trim()} readOnly hidden />
            <div>
              <label htmlFor="admin-password" className={LABEL_CLASS}>Password</label>
              <input
                id="admin-password"
                required
                autoFocus
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className={INPUT_CLASS}
                data-testid="admin-input-password"
              />
            </div>
            {error && <p className="text-sm text-red-400 font-inter" role="alert" data-testid="admin-login-error">{error}</p>}
            <button type="submit" disabled={submitting} className={SUBMIT_CLASS} data-testid="admin-login-submit">
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
            {isEmail && (
              <div className="text-center">
                <button type="button" onClick={handleForgot} disabled={submitting} className={LINK_CLASS}>Forgot password?</button>
              </div>
            )}
          </form>
        )}

        {(step === 'check_email' || step === 'reset_sent') && (
          <div className="space-y-4 font-inter" role="status">
            <div className="flex items-center gap-3 text-neon-500 mt-3">
              <MailCheck size={28} aria-hidden="true" />
              <p className="text-white font-semibold">Check your inbox</p>
            </div>
            {step === 'check_email' ? (
              <p className="text-frost-500 text-sm">
                You've been given access but haven't set a password yet. We've emailed{' '}
                <span className="text-white">{identifier.trim()}</span> a link to create your password.
              </p>
            ) : (
              <p className="text-frost-500 text-sm">
                If <span className="text-white">{identifier.trim()}</span> has access, we've emailed it a link to set a new password.
              </p>
            )}
            <p className="text-frost-500 text-sm">The link works for 7 days. Don't see it? Check your spam folder, or ask the account owner to resend it.</p>
            <button type="button" onClick={startOver} className={LINK_CLASS}>Back to sign in</button>
          </div>
        )}
      </div>
    </div>
  );
}
