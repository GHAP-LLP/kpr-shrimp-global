'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Loader2, Trash2 } from 'lucide-react';
import { adminFetch } from '@/lib/adminApi';
import AdminShell, { useAdminSession } from '@/components/admin/AdminShell';

const PAGE_SIZE = 20;

const TYPE_LABELS = {
  sample_request: 'Sample request',
  contact: 'Contact',
  document_request: 'Document request',
};

const STATUS_COLORS = {
  new: 'bg-neon-500/20 text-neon-500 border-neon-500/30',
  read: 'bg-white/10 text-frost-500 border-white/10',
  responded: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  archived: 'bg-white/5 text-frost-500/60 border-white/10',
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(() => new Set());
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const session = useAdminSession();
  const isOwner = session?.role === 'owner';

  // Reset to the first page whenever the filters change.
  useEffect(() => { setPage(1); }, [type, status]);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (type) params.set('type', type);
    if (status) params.set('status', status);
    params.set('page', String(page));
    params.set('page_size', String(PAGE_SIZE));
    const res = await adminFetch(`/admin/enquiries?${params.toString()}`);
    if (res.status === 401) {
      router.push('/admin/login');
      return;
    }
    const data = await res.json();
    setItems(data.items || []);
    setTotal(data.total || 0);
    setSelected(new Set());
    setLoading(false);
  }, [type, status, page, router]);

  useEffect(() => { load(); }, [load]);

  const toggle = (id) => setSelected(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });
  const allSelected = items.length > 0 && items.every(i => selected.has(i.id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(items.map(i => i.id)));

  // Permanent, owner-only (the server enforces it too).
  const deleteIds = async (ids, label) => {
    if (!ids.length) return;
    if (!window.confirm(`Permanently delete ${label}? This can't be undone.`)) return;
    setDeleting(true); setError('');
    try {
      const res = await adminFetch('/admin/enquiries/delete', { method: 'POST', body: JSON.stringify({ ids }) });
      if (res.status === 401) { router.push('/admin/login'); return; }
      if (!res.ok) { setError(res.status === 403 ? 'Only the account owner can delete enquiries.' : "Couldn't delete. Please try again."); return; }
      // Step back a page if this one is now empty.
      if (ids.length >= items.length && page > 1) setPage(p => p - 1); else load();
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminShell>
        <div className="mb-8">
          <h1 className="font-fraunces text-3xl text-white mb-1">Enquiries</h1>
          <p className="text-frost-500 text-sm font-inter">{total} total</p>
        </div>

        <div className="flex flex-wrap gap-3 mb-6">
          <select value={type} onChange={e => setType(e.target.value)} className="px-3 py-2 text-sm bg-white/5 border border-white/10 rounded-md text-white font-inter" data-testid="filter-type">
            <option value="">All types</option>
            <option value="sample_request">Sample request</option>
            <option value="contact">Contact</option>
            <option value="document_request">Document request</option>
          </select>
          <select value={status} onChange={e => setStatus(e.target.value)} className="px-3 py-2 text-sm bg-white/5 border border-white/10 rounded-md text-white font-inter" data-testid="filter-status">
            <option value="">All statuses</option>
            <option value="new">New</option>
            <option value="read">Read</option>
            <option value="responded">Responded</option>
            <option value="archived">Archived</option>
          </select>
          {isOwner && selected.size > 0 && (
            <button
              onClick={() => deleteIds([...selected], `${selected.size} ${selected.size === 1 ? 'enquiry' : 'enquiries'}`)}
              disabled={deleting}
              className="ml-auto flex items-center gap-2 px-3 py-2 text-sm rounded-md border border-red-400/40 text-red-300 hover:bg-red-500/10 disabled:opacity-50 font-inter"
              data-testid="delete-selected"
            >
              {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} Delete selected ({selected.size})
            </button>
          )}
        </div>
        {error && <p className="text-sm text-red-400 font-inter mb-4" role="alert">{error}</p>}

        {loading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="animate-spin text-frost-500" size={28} /></div>
        ) : items.length === 0 ? (
          <p className="text-frost-500 font-inter py-12 text-center">No enquiries found.</p>
        ) : (
          <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
            <table className="w-full text-sm font-inter">
              <thead className="bg-white/10 text-frost-500 text-xs uppercase tracking-wider">
                <tr>
                  {isOwner && (
                    <th className="px-4 py-3 w-10">
                      <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all on this page" className="accent-neon-700" />
                    </th>
                  )}
                  <th className="text-left px-4 py-3">Type</th>
                  <th className="text-left px-4 py-3">Name</th>
                  <th className="text-left px-4 py-3">Company</th>
                  <th className="text-left px-4 py-3">Email</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-left px-4 py-3">Received</th>
                  {isOwner && <th className="px-4 py-3"><span className="sr-only">Delete</span></th>}
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id} className="border-t border-white/10 hover:bg-white/5 cursor-pointer" onClick={() => router.push(`/admin/enquiries/${item.id}`)} data-testid={`enquiry-row-${item.id}`}>
                    {isOwner && (
                      <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                        <input type="checkbox" checked={selected.has(item.id)} onChange={() => toggle(item.id)} aria-label={`Select enquiry from ${item.name}`} className="accent-neon-700" />
                      </td>
                    )}
                    <td className="px-4 py-3 text-frost-500">{TYPE_LABELS[item.type] || item.type}</td>
                    <td className="px-4 py-3 text-white">{item.name}</td>
                    <td className="px-4 py-3 text-frost-500">{item.company || '—'}</td>
                    <td className="px-4 py-3 text-frost-500">{item.email}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded border text-xs ${STATUS_COLORS[item.status] || STATUS_COLORS.new}`}>{item.status}</span>
                    </td>
                    <td className="px-4 py-3 text-frost-500 whitespace-nowrap">{new Date(item.created_at).toLocaleString('en-GB')}</td>
                    {isOwner && (
                      <td className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => deleteIds([item.id], `the enquiry from ${item.name}`)}
                          disabled={deleting}
                          className="p-1.5 rounded text-frost-500 hover:text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                          aria-label={`Delete enquiry from ${item.name}`}
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && total > PAGE_SIZE && (
          <div className="flex items-center justify-between mt-6" data-testid="admin-pagination">
            <p className="text-frost-500 text-xs font-inter">
              Page {page} of {Math.ceil(total / PAGE_SIZE)}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="flex items-center gap-1 px-3 py-2 text-sm bg-white/5 border border-white/10 rounded-md text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/10 transition-colors font-inter"
                data-testid="admin-prev-page"
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={page >= Math.ceil(total / PAGE_SIZE)}
                className="flex items-center gap-1 px-3 py-2 text-sm bg-white/5 border border-white/10 rounded-md text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/10 transition-colors font-inter"
                data-testid="admin-next-page"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
    </AdminShell>
  );
}
