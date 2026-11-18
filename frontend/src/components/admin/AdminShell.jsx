'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Inbox, Building2, Users, LogOut } from 'lucide-react';
import { adminFetch } from '@/lib/adminApi';

const TABS = [
  { href: '/admin', label: 'Enquiries', icon: Inbox, match: p => p === '/admin' || p.startsWith('/admin/enquiries') },
  { href: '/admin/prospects', label: 'Prospects', icon: Building2, match: p => p.startsWith('/admin/prospects') },
  { href: '/admin/contacts', label: 'Contacts', icon: Users, match: p => p.startsWith('/admin/contacts') },
];

export default function AdminShell({ children, wide = false }) {
  const pathname = usePathname();
  const router = useRouter();

  const logout = async () => {
    await adminFetch('/admin/logout', { method: 'POST' });
    router.push('/admin/login');
  };

  return (
    <div className="min-h-screen bg-frost-900">
      <div className="border-b border-white/10 bg-frost-900/95 sticky top-0 z-30 backdrop-blur">
        <div className={`${wide ? 'max-w-[1400px]' : 'max-w-6xl'} mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4`}>
          <nav className="flex gap-1 overflow-x-auto" aria-label="Admin sections">
            {TABS.map(({ href, label, icon: Icon, match }) => {
              const active = match(pathname);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-2 px-3 sm:px-4 py-4 text-sm font-inter border-b-2 transition-colors whitespace-nowrap ${active ? 'border-neon-500 text-white' : 'border-transparent text-frost-500 hover:text-white'}`}
                >
                  <Icon size={16} /> {label}
                </Link>
              );
            })}
          </nav>
          <button onClick={logout} className="flex items-center gap-2 text-sm text-frost-500 hover:text-white transition-colors font-inter shrink-0" data-testid="admin-logout">
            <LogOut size={16} /> <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </div>
      <div className={`${wide ? 'max-w-[1400px]' : 'max-w-6xl'} mx-auto px-4 sm:px-6 lg:px-8 py-8`}>
        {children}
      </div>
    </div>
  );
}
