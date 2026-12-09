'use client';
import { useEffect, useMemo, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Search, Phone, Plus, Upload, AlertCircle, Linkedin, X } from 'lucide-react';
import AdminShell from '@/components/admin/AdminShell';
import { adminFetch } from '@/lib/adminApi';
import {
  STAGES, STAGE_BY_ID, PRIORITIES, PRIORITY_BY_ID, PRAWN, Badge, LoadError, INPUT, SELECT, BUTTON, GHOST_BUTTON,
  isOverdue, formatDate, extractPhones, telHref,
} from '@/components/admin/prospectUi';

const FILTER_KEY = 'admin-prospect-filters';
const DEFAULT_FILTERS = { search: '', priority: '', stage: '', prawn: '', segment: '', list: 'researched', sort: 'priority' };

function loadFilters() {
  try { return { ...DEFAULT_FILTERS, ...JSON.parse(sessionStorage.getItem(FILTER_KEY) || '{}') }; } catch { return DEFAULT_FILTERS; }
}

function StatTile({ label, value, hint, onClick, active }) {
  return (
    <button onClick={onClick} className={`text-left rounded-xl border px-4 py-3 transition-colors ${active ? 'bg-neon-500/10 border-neon-500/40' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}>
      <p className="text-2xl font-fraunces text-white">{value}</p>
      <p className="text-xs text-frost-500 font-inter">{label}</p>
      {hint && <p className="text-[11px] text-frost-500/70 font-inter mt-0.5">{hint}</p>}
    </button>
  );
}

function AddCompanyForm({ onCreated, onCancel }) {
  const [form, setForm] = useState({ name: '', segment: '', town: '', phone: '', general_email: '', website: '', priority: '2' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const submit = async e => {
    e.preventDefault();
    setSaving(true); setError('');
    const res = await adminFetch('/admin/prospects', { method: 'POST', body: JSON.stringify(form) });
    setSaving(false);
    if (!res.ok) { setError('Could not save. Check the fields and try again.'); return; }
    onCreated(await res.json());
  };
  const field = (key, label, props = {}) => (
    <label className="block">
      <span className="block text-xs text-frost-500 font-inter mb-1">{label}</span>
      <input value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} className={INPUT} {...props} />
    </label>
  );
  return (
    <form onSubmit={submit} className="bg-white/5 border border-white/10 rounded-xl p-5 mb-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
      {field('name', 'Company name *', { required: true, autoFocus: true })}
      {field('segment', 'Type of business', { placeholder: 'e.g. Cash & carry' })}
      {field('town', 'Town')}
      {field('phone', 'Phone')}
      {field('general_email', 'Email')}
      {field('website', 'Website')}
      <label className="block">
        <span className="block text-xs text-frost-500 font-inter mb-1">Priority</span>
        <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })} className={`${SELECT} w-full`}>
          {PRIORITIES.slice(0, 3).map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
      </label>
      <div className="sm:col-span-2 flex items-end gap-3">
        <button type="submit" disabled={saving} className={BUTTON}>{saving && <Loader2 size={14} className="animate-spin" />} Add company</button>
        <button type="button" onClick={onCancel} className={GHOST_BUTTON}>Cancel</button>
        {error && <p className="text-sm text-rose-300 font-inter">{error}</p>}
      </div>
    </form>
  );
}

export default function ProspectsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [adding, setAdding] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => { setFilters(loadFilters()); }, []);
  useEffect(() => { try { sessionStorage.setItem(FILTER_KEY, JSON.stringify(filters)); } catch { /* storage unavailable */ } }, [filters]);

  const load = useCallback(async () => {
    setLoading(true); setFailed(false);
    try {
      const [listRes, sumRes] = await Promise.all([adminFetch('/admin/prospects'), adminFetch('/admin/prospects/summary')]);
      if (listRes.status === 401) { router.push('/admin/login'); return; }
      if (!listRes.ok) throw new Error(String(listRes.status));
      setItems((await listRes.json()).items || []);
      if (sumRes.ok) setSummary(await sumRes.json());
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }, [router]);
  useEffect(() => { load(); }, [load]);

  const set = (key, value) => setFilters(f => ({ ...f, [key]: f[key] === value && key !== 'search' ? '' : value }));

  const listItems = useMemo(() => items.filter(i => {
    if (filters.list === 'all') return true;
    if (filters.list === 'longlist' || filters.list === 'billingsgate') return i.source_type === filters.list;
    return i.source_type !== 'longlist' && i.source_type !== 'billingsgate';
  }), [items, filters.list]);
  const segments = useMemo(() => [...new Set(listItems.map(i => i.segment).filter(Boolean))].sort(), [listItems]);
  const stageCounts = useMemo(() => listItems.reduce((acc, i) => { acc[i.stage || 'new'] = (acc[i.stage || 'new'] || 0) + 1; return acc; }, {}), [listItems]);

  const visible = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const rows = listItems.filter(i =>
      (!filters.priority || i.priority === filters.priority)
      && (!filters.stage || (filters.stage === 'due' ? isOverdue(i) : (i.stage || 'new') === filters.stage))
      && (!filters.prawn || i.prawn_status === filters.prawn)
      && (!filters.segment || i.segment === filters.segment)
      && (!q || [i.name, i.town, i.segment, i.postcode].some(v => (v || '').toLowerCase().includes(q))));
    const by = {
      priority: (a, b) => (a.priority || '9').localeCompare(b.priority || '9') || a.name.localeCompare(b.name),
      name: (a, b) => a.name.localeCompare(b.name),
      next: (a, b) => (a.next_action_date || '9999').localeCompare(b.next_action_date || '9999'),
      recent: (a, b) => (b.last_contacted_at || '').localeCompare(a.last_contacted_at || ''),
    }[filters.sort];
    return [...rows].sort(by);
  }, [listItems, filters]);

  const activeFilters = ['search', 'priority', 'stage', 'prawn', 'segment'].filter(k => filters[k]);

  return (
    <AdminShell wide>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-fraunces text-3xl text-white mb-1">Prospects</h1>
          <p className="text-frost-500 text-sm font-inter">Companies to sell to, with the research behind each one.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/prospects/import" className={GHOST_BUTTON}><Upload size={15} /> Import research</Link>
          <button onClick={() => setAdding(a => !a)} className={BUTTON}><Plus size={15} /> Add company</button>
        </div>
      </div>

      {adding && <AddCompanyForm onCancel={() => setAdding(false)} onCreated={doc => router.push(`/admin/prospects/${doc.id}`)} />}

      {loading ? (
        <div className="flex items-center justify-center py-24"><Loader2 className="animate-spin text-frost-500" size={28} /></div>
      ) : failed ? (
        <LoadError onRetry={load} />
      ) : items.length === 0 ? (
        <div className="bg-white/5 border border-white/10 rounded-xl p-10 text-center">
          <p className="text-white font-inter mb-2">No prospects yet.</p>
          <p className="text-frost-500 text-sm font-inter mb-5">Import the research file to load companies, contacts and account briefs.</p>
          <Link href="/admin/prospects/import" className={BUTTON}><Upload size={15} /> Import research</Link>
        </div>
      ) : (
        <>
          {summary && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
              <StatTile label="Researched companies" value={summary.researched} hint={summary.companies - summary.researched - (summary.billingsgate || 0) > 0 ? `+${summary.companies - summary.researched - (summary.billingsgate || 0)} on longlist` : null} onClick={() => setFilters({ ...DEFAULT_FILTERS, list: 'researched' })} active={false} />
              <StatTile label="Pursue first" value={summary.by_priority?.['1'] || 0} onClick={() => set('priority', '1')} active={filters.priority === '1'} />
              <StatTile label="Stock frozen prawns" value={summary.stocks_prawns} onClick={() => set('prawn', 'YES')} active={filters.prawn === 'YES'} />
              <StatTile label="Follow-ups due" value={summary.follow_ups_due} hint="next action today or earlier" onClick={() => set('stage', 'due')} active={filters.stage === 'due'} />
              <Link href="/admin/contacts" className="text-left rounded-xl border px-4 py-3 bg-white/5 border-white/10 hover:bg-white/10 transition-colors">
                <p className="text-2xl font-fraunces text-white">{summary.contacts}</p>
                <p className="text-xs text-frost-500 font-inter">Named contacts</p>
              </Link>
            </div>
          )}

          <div className="flex gap-2 overflow-x-auto pb-2 mb-4" role="group" aria-label="Filter by pipeline stage">
            {STAGES.map(s => (
              <button
                key={s.id}
                onClick={() => set('stage', s.id)}
                className={`shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-inter transition-colors ${filters.stage === s.id ? 'bg-white text-frost-900 border-white' : 'border-white/15 text-frost-500 hover:text-white'}`}
              >
                {s.label} <span className={filters.stage === s.id ? 'text-frost-700' : 'text-white/80'}>{stageCounts[s.id] || 0}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 mb-4">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-frost-500" />
              <input value={filters.search} onChange={e => set('search', e.target.value)} placeholder="Search company, town, type or postcode" className={`${INPUT} pl-9`} aria-label="Search prospects" />
            </div>
            <select value={filters.list} onChange={e => setFilters(f => ({ ...f, list: e.target.value }))} className={SELECT} aria-label="Which list">
              <option value="researched">Researched</option>
              <option value="longlist">Longlist (not researched)</option>
              <option value="billingsgate">Billingsgate Market traders</option>
              <option value="all">All companies</option>
            </select>
            <select value={filters.priority} onChange={e => setFilters(f => ({ ...f, priority: e.target.value }))} className={SELECT} aria-label="Priority">
              <option value="">Any priority</option>
              {PRIORITIES.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
            <select value={filters.segment} onChange={e => setFilters(f => ({ ...f, segment: e.target.value }))} className={`${SELECT} max-w-[220px]`} aria-label="Type of business">
              <option value="">Any type</option>
              {segments.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={filters.prawn} onChange={e => setFilters(f => ({ ...f, prawn: e.target.value }))} className={SELECT} aria-label="Prawns">
              <option value="">Prawns: any</option>
              <option value="YES">Stocks prawns</option>
              <option value="UNKNOWN">Unknown</option>
              <option value="NO">No prawns</option>
            </select>
            <select value={filters.sort} onChange={e => setFilters(f => ({ ...f, sort: e.target.value }))} className={SELECT} aria-label="Sort">
              <option value="priority">Sort: priority</option>
              <option value="next">Sort: next action date</option>
              <option value="recent">Sort: last contacted</option>
              <option value="name">Sort: name</option>
            </select>
          </div>

          <div className="flex items-center gap-3 mb-3 text-xs text-frost-500 font-inter">
            <span>{visible.length} {visible.length === 1 ? 'company' : 'companies'}</span>
            {activeFilters.length > 0 && (
              <button onClick={() => setFilters(f => ({ ...DEFAULT_FILTERS, list: f.list, sort: f.sort }))} className="inline-flex items-center gap-1 text-neon-500 hover:underline">
                <X size={12} /> Clear filters
              </button>
            )}
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl overflow-x-auto">
            <table className="w-full text-sm font-inter min-w-[900px]">
              <thead className="bg-white/10 text-frost-500 text-xs uppercase tracking-wider">
                <tr>
                  <th className="text-left px-4 py-3 w-16">Priority</th>
                  <th className="text-left px-4 py-3">Company</th>
                  <th className="text-left px-4 py-3">Town</th>
                  <th className="text-left px-4 py-3">Prawns</th>
                  <th className="text-left px-4 py-3">Stage</th>
                  <th className="text-left px-4 py-3">Next action</th>
                  <th className="text-left px-4 py-3">People</th>
                  <th className="text-left px-4 py-3">Call</th>
                </tr>
              </thead>
              <tbody>
                {visible.map(item => {
                  const pr = PRIORITY_BY_ID[item.priority] || PRIORITY_BY_ID['3'];
                  const st = STAGE_BY_ID[item.stage || 'new'];
                  const phone = extractPhones(item.phone)[0];
                  const overdue = isOverdue(item);
                  return (
                    <tr key={item.id} className="border-t border-white/10 hover:bg-white/5 cursor-pointer" onClick={() => router.push(`/admin/prospects/${item.id}`)}>
                      <td className="px-4 py-3"><Badge className={pr.badge}>{pr.short}</Badge></td>
                      <td className="px-4 py-3">
                        <Link href={`/admin/prospects/${item.id}`} onClick={e => e.stopPropagation()} className="text-white hover:text-neon-500 font-medium">{item.name}</Link>
                        <p className="text-xs text-frost-500">{item.segment}</p>
                      </td>
                      <td className="px-4 py-3 text-frost-500 max-w-[240px]"><span className="line-clamp-2" title={item.town}>{item.town}</span></td>
                      <td className="px-4 py-3">{item.prawn_status && <Badge className={(PRAWN[item.prawn_status] || PRAWN.UNKNOWN).badge}>{item.prawn_status === 'YES' ? 'Yes' : item.prawn_status === 'NO' ? 'No' : '?'}</Badge>}</td>
                      <td className="px-4 py-3"><Badge className={st.badge}>{st.label}</Badge></td>
                      <td className="px-4 py-3 max-w-[260px]">
                        {item.next_action_date && (
                          <p className={`text-xs flex items-center gap-1 ${overdue ? 'text-rose-300' : 'text-frost-500'}`}>
                            {overdue && <AlertCircle size={12} />}{formatDate(item.next_action_date)}
                          </p>
                        )}
                        <p className="text-frost-500 truncate">{item.next_action || ''}</p>
                      </td>
                      <td className="px-4 py-3 text-frost-500 whitespace-nowrap">
                        {item.contact_count || 0}
                        {item.linkedin_count > 0 && <span className="inline-flex items-center gap-0.5 ml-2 text-xs"><Linkedin size={12} />{item.linkedin_count}</span>}
                      </td>
                      <td className="px-4 py-3">
                        {phone && (
                          <a href={telHref(phone)} onClick={e => e.stopPropagation()} className="inline-flex items-center gap-1 text-xs text-frost-500 hover:text-white whitespace-nowrap" title={`Call ${phone}`}>
                            <Phone size={13} /> {phone}
                          </a>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {visible.length === 0 && (
                  <tr><td colSpan={8} className="px-4 py-12 text-center text-frost-500">No companies match these filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AdminShell>
  );
}
