'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { adminFetch } from '@/lib/adminApi';
import { clearAdminSession } from '@/components/admin/AdminShell';

const INPUT_CLASS = "w-full px-4 py-2.5 border border-white/10 rounded-md text-sm text-white placeholder-frost-500/60 focus:outline-none focus:ring-2 focus:ring-neon-500 focus:border-transparent bg-white/5 font-inter";
const LABEL_CLASS = "block text-xs font-medium text-frost-500 mb-1.5 uppercase tracking-wider font-inter";
const MIN_LENGTH = 10;

// Landing page for invitation and password-reset links. The token arrives in the
// URL fragment (#token=...) so it is never sent to, or logged by, any server.
export default function AdminSetupPage() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [state, setState] = useState('loading'); // loading | ready | invalid | offline
  const [info, setInfo] = useState(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const t = new URLSearchParams(window.location.hash.slice(1)).get('token') || '';
    setToken(t);
    if (!t) { setState('invalid'); return; }
    adminFetch('/admin/setup/check', { method: 'POST', body: JSON.stringify({ token: t }) })
      .then(async res => {
        if (!res.ok) { setState('invalid'); return; }
        setInfo(await res.json());
        setState('ready');
      })
      .catch(() => setState('offline'));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < MIN_LENGTH) { setError(`Use at least ${MIN_LENGTH} characters.`); return; }
    if (password !== confirm) { setError("The two passwords don't match."); return; }
    setSubmitting(true);
    try {
      const res = await adminFetch('/admin/setup', { method: 'POST', body: JSON.stringify({ token, password }) });
      if (res.status === 400) { setState('invalid'); return; }
      if (res.status === 429) { setError('Too many attempts. Please wait a minute and try again.'); return; }
      if (!res.ok) { setError('Something went wrong. Please try again.'); return; }
      // Clear the token from the address bar before moving on.
      window.history.replaceState(null, '', '/admin/setup');
      clearAdminSession();
      router.push('/admin');
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const isReset = info?.kind === 'reset';

  return (
    <div className="min-h-screen bg-frost-900 flex items-center justify-center px-4">
      <div className="bg-white/5 border border-white/10 rounded-xl p-8 max-w-sm w-full font-inter">
        {state === 'loading' && (
          <div className="flex items-center gap-3 text-frost-500 text-sm" role="status">
            <Loader2 size={18} className="animate-spin" /> Checking your link...
          </div>
        )}

        {state === 'invalid' && (
          <div className="space-y-4">
            <h1 className="font-fraunces text-2xl text-white">Link expired</h1>
            <p className="text-frost-500 text-sm">
              This link has expired or has already been used. Go to the login page and enter your email — if you still need to set a password, we'll send you a fresh link.
            </p>
            <Link href="/admin/login" className="inline-block text-sm text-white underline underline-offset-2">Go to login</Link>
          </div>
        )}

        {state === 'offline' && (
          <div className="space-y-4">
            <h1 className="font-fraunces text-2xl text-white">Couldn't reach the server</h1>
            <p className="text-frost-500 text-sm">The server may be waking up. Wait a moment, then reload this page.</p>
            <button type="button" onClick={() => window.location.reload()} className="text-sm text-white underline underline-offset-2">Reload</button>
          </div>
        )}

        {state === 'ready' && (
          <form onSubmit={handleSubmit} className="space-y-4" data-testid="admin-setup-form">
            <div>
              <h1 className="font-fraunces text-2xl text-white mb-1">{isReset ? 'Choose a new password' : 'Create your password'}</h1>
              <p className="text-frost-500 text-sm">
                For <span className="text-white">{info.email}</span>. You'll use this email and password to sign in from now on.
              </p>
            </div>
            <input type="text" autoComplete="username" value={info.email} readOnly hidden />
            <div>
              <label htmlFor="setup-password" className={LABEL_CLASS}>New password</label>
              <input id="setup-password" required autoFocus type="password" autoComplete="new-password" minLength={MIN_LENGTH}
                value={password} onChange={e => setPassword(e.target.value)} className={INPUT_CLASS} aria-describedby="setup-password-hint" />
              <p id="setup-password-hint" className="text-xs text-frost-500 mt-1.5">At least {MIN_LENGTH} characters.</p>
            </div>
            <div>
              <label htmlFor="setup-confirm" className={LABEL_CLASS}>Confirm password</label>
              <input id="setup-confirm" required type="password" autoComplete="new-password"
                value={confirm} onChange={e => setConfirm(e.target.value)} className={INPUT_CLASS} />
            </div>
            {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
            <button type="submit" disabled={submitting} className="w-full py-3 bg-neon-700 hover:bg-neon-800 disabled:opacity-60 text-white font-semibold rounded-md transition-colors flex items-center justify-center gap-2">
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting ? 'Saving...' : isReset ? 'Save and sign in' : 'Create password and sign in'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
