'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Inbox, Building2, Users, LogOut, KeyRound, Lock, Fish } from 'lucide-react';
import { adminFetch } from '@/lib/adminApi';

const TABS = [
  { href: '/admin', label: 'Enquiries', icon: Inbox, match: p => p === '/admin' || p.startsWith('/admin/enquiries') },
  { href: '/admin/prospects', label: 'Prospects', icon: Building2, match: p => p.startsWith('/admin/prospects') },
  { href: '/admin/contacts', label: 'Contacts', icon: Users, match: p => p.startsWith('/admin/contacts') },
  { href: '/admin/billingsgate', label: 'Billingsgate', icon: Fish, match: p => p.startsWith('/admin/billingsgate') },
  { href: '/admin/access', label: 'Access', icon: KeyRound, match: p => p.startsWith('/admin/access'), ownerOnly: true },
];

// Who is signed in, fetched once per page load and shared by every admin page.
let sessionPromise = null;
export function getAdminSession() {
  if (!sessionPromise) {
    sessionPromise = adminFetch('/admin/me')
      .then(res => (res.ok ? res.json() : null))
      .catch(() => null)
      .then(session => {
        if (!session) sessionPromise = null; // retry next time rather than caching a failure
        return session;
      });
  }
  return sessionPromise;
}

export function clearAdminSession() {
  sessionPromise = null;
}

export function useAdminSession() {
  const [session, setSession] = useState(undefined); // undefined = loading, null = unknown
  useEffect(() => {
    let alive = true;
    getAdminSession().then(s => { if (alive) setSession(s); });
    return () => { alive = false; };
  }, []);
  return session;
}

export default function AdminShell({ children, wide = false }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useAdminSession();
  const isOwner = session?.role === 'owner';

  const logout = async () => {
    await adminFetch('/admin/logout', { method: 'POST' });
    clearAdminSession();
    router.push('/admin/login');
  };

  return (
    <div className="min-h-screen bg-frost-900">
      <div className="border-b border-white/10 bg-frost-900/95 sticky top-0 z-30 backdrop-blur">
        <div className={`${wide ? 'max-w-[1400px]' : 'max-w-6xl'} mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4`}>
          <nav className="flex gap-1 overflow-x-auto" aria-label="Admin sections">
            {TABS.map(({ href, label, icon: Icon, match, ownerOnly }) => {
              const active = match(pathname);
              const locked = ownerOnly && session && !isOwner;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  title={locked ? 'Managed by the account owner' : undefined}
                  className={`flex items-center gap-2 px-3 sm:px-4 py-4 text-sm font-inter border-b-2 transition-colors whitespace-nowrap ${active ? 'border-neon-500 text-white' : 'border-transparent text-frost-500 hover:text-white'} ${locked ? 'opacity-60' : ''}`}
                >
                  {locked ? <Lock size={16} aria-hidden="true" /> : <Icon size={16} aria-hidden="true" />} {label}
                  {locked && <span className="sr-only">(locked)</span>}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-4 shrink-0">
            {session?.username && (
              <span className="hidden md:inline text-xs text-frost-500 font-inter truncate max-w-[220px]" title={session.username}>
                {session.username}{isOwner ? ' · owner' : ''}
              </span>
            )}
            <button onClick={logout} className="flex items-center gap-2 text-sm text-frost-500 hover:text-white transition-colors font-inter" data-testid="admin-logout">
              <LogOut size={16} /> <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </div>
      <div className={`${wide ? 'max-w-[1400px]' : 'max-w-6xl'} mx-auto px-4 sm:px-6 lg:px-8 py-8`}>
        {children}
      </div>
    </div>
  );
}
