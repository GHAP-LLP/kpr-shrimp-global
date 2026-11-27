'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Lock, Mail, Copy, Check, Trash2, UserPlus, AlertTriangle } from 'lucide-react';
import AdminShell, { useAdminSession } from '@/components/admin/AdminShell';
import { adminFetch } from '@/lib/adminApi';
import { Badge, LoadError, INPUT, BUTTON, GHOST_BUTTON, formatDate } from '@/components/admin/prospectUi';

const STATUS = {
  invited: { label: 'Invited — no password yet', className: 'border-amber-400/40 text-amber-300 bg-amber-400/10' },
  active: { label: 'Active', className: 'border-emerald-400/40 text-emerald-300 bg-emerald-400/10' },
};

function CopyLink({ url }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked: the link is selectable below */ }
  };
  return (
    <div className="mt-3 p-3 rounded-md bg-white/5 border border-white/10 text-xs font-inter space-y-2">
      <p className="text-frost-500">Password link (works for 7 days). Send it to them privately if the email doesn't arrive:</p>
      <div className="flex gap-2 items-start">
        <code className="flex-1 break-all text-white select-all">{url}</code>
        <button type="button" onClick={copy} className={GHOST_BUTTON} aria-label="Copy link">
          {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
}

function Locked() {
  return (
    <div className="max-w-lg mx-auto mt-16 text-center bg-white/5 border border-white/10 rounded-xl p-10 font-inter">
      <Lock size={32} className="mx-auto text-frost-500 mb-4" aria-hidden="true" />
      <h1 className="font-fraunces text-2xl text-white mb-2">Access is managed by the owner</h1>
      <p className="text-frost-500 text-sm">Only the account owner can give or remove access to the admin panel. Ask them if someone on your team needs an account.</p>
    </div>
  );
}

function AccessManager() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [email, setEmail] = useState('');
  const [sendEmail, setSendEmail] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null); // { userId, text, url }

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await adminFetch('/admin/users');
      if (res.status === 401) { router.push('/admin/login'); return; }
      if (!res.ok) throw new Error();
      setData(await res.json());
    } catch {
      setFailed(true);
    }
  }, [router]);

  useEffect(() => { load(); }, [load]);

  const invite = async (e) => {
    e.preventDefault();
    setError(''); setNotice(null); setBusy('invite');
    try {
      const res = await adminFetch('/admin/users', { method: 'POST', body: JSON.stringify({ email: email.trim(), send_email: sendEmail }) });
      if (res.status === 409) { setError('That email already has access.'); return; }
      if (res.status === 422) { setError('Enter a valid email address.'); return; }
      if (!res.ok) { setError("Couldn't give access. Please try again."); return; }
      const body = await res.json();
      setNotice({
        userId: body.user.id,
        text: body.email_sent
          ? `Invitation sent to ${body.user.email}.`
          : `${body.user.email} can now sign in at /admin/login — entering their email there sends them a link to create a password.`,
        url: body.setup_url,
      });
      setEmail('');
      load();
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setBusy('');
    }
  };

  const resend = async (user) => {
    setError(''); setNotice(null); setBusy(user.id);
    try {
      const res = await adminFetch(`/admin/users/${user.id}/link`, { method: 'POST' });
      if (!res.ok) { setError("Couldn't create a new link. Please try again."); return; }
      const body = await res.json();
      const what = user.status === 'active' ? 'Password reset link' : 'Invitation';
      setNotice({
        userId: user.id,
        text: body.email_sent ? `${what} sent to ${user.email}.` : `Email isn't set up on the server, so nothing was sent — copy the link below to ${user.email}.`,
        url: body.setup_url,
      });
      load();
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setBusy('');
    }
  };

  const remove = async (user) => {
    if (!window.confirm(`Remove admin access for ${user.email}? They will be signed out immediately.`)) return;
    setError(''); setNotice(null); setBusy(user.id);
    try {
      const res = await adminFetch(`/admin/users/${user.id}`, { method: 'DELETE' });
      if (!res.ok && res.status !== 404) { setError("Couldn't remove access. Please try again."); return; }
      load();
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setBusy('');
    }
  };

  if (failed) return <LoadError onRetry={load} />;
  if (!data) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-frost-500" /></div>;

  return (
    <div className="space-y-8 font-inter">
      <div>
        <h1 className="font-fraunces text-3xl text-white mb-1">Access</h1>
        <p className="text-frost-500 text-sm">People who can sign in to this admin panel. They can see and work on enquiries, prospects and contacts. Only you can manage this page.</p>
      </div>

      {!data.email_configured && (
        <div className="flex gap-3 p-4 rounded-md border border-amber-400/30 bg-amber-400/10 text-amber-200 text-sm">
          <AlertTriangle size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
          <p>Email sending isn't set up on the server (Resend), so invitations can't be emailed. Copy each person's link and send it to them yourself.</p>
        </div>
      )}

      <form onSubmit={invite} className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4">
        <h2 className="text-white font-semibold flex items-center gap-2"><UserPlus size={18} aria-hidden="true" /> Give access</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <label htmlFor="invite-email" className="sr-only">Email address</label>
          <input id="invite-email" type="email" required placeholder="name@iaquatic.com" value={email}
            onChange={e => setEmail(e.target.value)} className={`${INPUT} sm:max-w-md`} />
          <button type="submit" disabled={busy === 'invite'} className={BUTTON}>
            {busy === 'invite' ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />} Give access
          </button>
        </div>
        <label className="flex items-center gap-2 text-sm text-frost-500 cursor-pointer w-fit">
          <input type="checkbox" checked={sendEmail} onChange={e => setSendEmail(e.target.checked)} className="accent-neon-700" />
          Email them an invitation link now
        </label>
        <p className="text-xs text-frost-500">Either way, when they enter their email at iaquatic.com/admin/login they'll be emailed a link to create their own password.</p>
      </form>

      {error && <p className="text-sm text-red-400" role="alert">{error}</p>}

      <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-frost-500 border-b border-white/10">
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium hidden md:table-cell">Added</th>
              <th className="px-4 py-3 font-medium hidden md:table-cell">Last sign-in</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            <tr>
              <td className="px-4 py-3 text-white">{data.owner}</td>
              <td className="px-4 py-3"><Badge className="border-neon-500/40 text-neon-500 bg-neon-500/10">Owner</Badge></td>
              <td className="px-4 py-3 hidden md:table-cell text-frost-500">—</td>
              <td className="px-4 py-3 hidden md:table-cell text-frost-500">—</td>
              <td className="px-4 py-3 text-right text-xs text-frost-500">Password set on the server</td>
            </tr>
            {data.users.map(user => (
              <tr key={user.id} className="align-top">
                <td className="px-4 py-3 text-white">
                  {user.email}
                  {notice?.userId === user.id && (
                    <>
                      <p className="mt-2 text-xs text-emerald-300" role="status">{notice.text}</p>
                      {notice.url && <CopyLink url={notice.url} />}
                    </>
                  )}
                </td>
                <td className="px-4 py-3"><Badge className={STATUS[user.status]?.className}>{STATUS[user.status]?.label || user.status}</Badge></td>
                <td className="px-4 py-3 hidden md:table-cell text-frost-500">{formatDate(user.invited_at)}</td>
                <td className="px-4 py-3 hidden md:table-cell text-frost-500">{user.last_login_at ? formatDate(user.last_login_at) : 'Never'}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2 flex-wrap">
                    <button type="button" onClick={() => resend(user)} disabled={busy === user.id} className={GHOST_BUTTON}>
                      <Mail size={14} /> {user.status === 'active' ? 'Reset password' : 'Resend invite'}
                    </button>
                    <button type="button" onClick={() => remove(user)} disabled={busy === user.id} className={`${GHOST_BUTTON} hover:text-red-300 hover:border-red-400/40`}>
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {data.users.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-frost-500">Nobody else has access yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AccessPage() {
  const session = useAdminSession();
  const router = useRouter();

  useEffect(() => {
    if (session === null) router.push('/admin/login');
  }, [session, router]);

  return (
    <AdminShell>
      {session === undefined || session === null
        ? <div className="flex justify-center py-20"><Loader2 className="animate-spin text-frost-500" /></div>
        : session.role === 'owner' ? <AccessManager /> : <Locked />}
    </AdminShell>
  );
}
