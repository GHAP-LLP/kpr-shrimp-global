'use client';
import { useEffect, useMemo, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Search, Linkedin, Mail, Phone, Check, X } from 'lucide-react';
import AdminShell from '@/components/admin/AdminShell';
import { adminFetch } from '@/lib/adminApi';
import {
  STAGES, STAGE_BY_ID, PRIORITIES, PRIORITY_BY_ID, MATCH, Badge, LoadError, INPUT, SELECT,
  extractEmails, extractPhones, telHref, safeUrl,
} from '@/components/admin/prospectUi';

const FILTER_KEY = 'admin-contact-filters';
const DEFAULT_FILTERS = { search: '', priority: '', match: '', stage: '', linkedin: '', checked: '' };

export default function ContactsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [failed, setFailed] = useState(false);

  useEffect(() => { try { setFilters({ ...DEFAULT_FILTERS, ...JSON.parse(sessionStorage.getItem(FILTER_KEY) || '{}') }); } catch { /* storage unavailable */ } }, []);
  useEffect(() => { try { sessionStorage.setItem(FILTER_KEY, JSON.stringify(filters)); } catch { /* storage unavailable */ } }, [filters]);

  const load = useCallback(async () => {
    setLoading(true); setFailed(false);
    try {
      const res = await adminFetch('/admin/prospect-contacts');
      if (res.status === 401) { router.push('/admin/login'); return; }
      if (!res.ok) throw new Error(String(res.status));
      setItems((await res.json()).items || []);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }, [router]);
  useEffect(() => { load(); }, [load]);

  const visible = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return items.filter(c =>
      (!filters.priority || c.company_priority === filters.priority)
      && (!filters.match || c.match === filters.match)
      && (!filters.stage || (c.stage || 'new') === filters.stage)
      && (!filters.linkedin || (filters.linkedin === 'yes' ? Boolean(safeUrl(c.linkedin_url)) : !safeUrl(c.linkedin_url)))
      && (!filters.checked || (filters.checked === 'yes' ? c.profile_checked : !c.profile_checked))
      && (!q || [c.name, c.role, c.company_name].some(v => (v || '').toLowerCase().includes(q))));
  }, [items, filters]);

  const toggleChecked = async c => {
    const res = await adminFetch(`/admin/prospect-contacts/${encodeURIComponent(c.id)}`, { method: 'PATCH', body: JSON.stringify({ profile_checked: !c.profile_checked }) });
    if (res.ok) setItems(list => list.map(x => (x.id === c.id ? { ...x, profile_checked: !c.profile_checked } : x)));
  };

  const set = (key, value) => setFilters(f => ({ ...f, [key]: value }));
  const filtered = Object.keys(DEFAULT_FILTERS).some(k => filters[k]);

  return (
    <AdminShell wide>
      <div className="mb-6">
        <h1 className="font-fraunces text-3xl text-white mb-1">Contacts</h1>
        <p className="text-frost-500 text-sm font-inter">Every named person at your prospects. Open a LinkedIn profile, then tick it once you've checked it.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-24"><Loader2 className="animate-spin text-frost-500" size={28} /></div>
      ) : failed ? (
        <LoadError onRetry={load} />
      ) : (
        <>
          <div className="flex flex-wrap gap-3 mb-4">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-frost-500" />
              <input value={filters.search} onChange={e => set('search', e.target.value)} placeholder="Search name, role or company" className={`${INPUT} pl-9`} aria-label="Search contacts" />
            </div>
            <select value={filters.priority} onChange={e => set('priority', e.target.value)} className={SELECT} aria-label="Company priority">
              <option value="">Any company priority</option>
              {PRIORITIES.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
            <select value={filters.linkedin} onChange={e => set('linkedin', e.target.value)} className={SELECT} aria-label="LinkedIn link">
              <option value="">LinkedIn: any</option>
              <option value="yes">Has LinkedIn link</option>
              <option value="no">No LinkedIn link</option>
            </select>
            <select value={filters.match} onChange={e => set('match', e.target.value)} className={SELECT} aria-label="LinkedIn match">
              <option value="">Match: any</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="PROBABLE">Probable</option>
              <option value="NOT FOUND">Not found</option>
            </select>
            <select value={filters.checked} onChange={e => set('checked', e.target.value)} className={SELECT} aria-label="Profile checked">
              <option value="">Checked: any</option>
              <option value="no">Not checked yet</option>
              <option value="yes">Checked</option>
            </select>
            <select value={filters.stage} onChange={e => set('stage', e.target.value)} className={SELECT} aria-label="Stage">
              <option value="">Any stage</option>
              {STAGES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-3 mb-3 text-xs text-frost-500 font-inter">
            <span>{visible.length} of {items.length} people</span>
            {filtered && <button onClick={() => setFilters(DEFAULT_FILTERS)} className="inline-flex items-center gap-1 text-neon-500 hover:underline"><X size={12} /> Clear filters</button>}
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl overflow-x-auto">
            <table className="w-full text-sm font-inter min-w-[960px]">
              <thead className="bg-white/10 text-frost-500 text-xs uppercase tracking-wider">
                <tr>
                  <th className="text-left px-4 py-3">Person</th>
                  <th className="text-left px-4 py-3">Company</th>
                  <th className="text-left px-4 py-3">LinkedIn</th>
                  <th className="text-left px-4 py-3">Email / phone</th>
                  <th className="text-left px-4 py-3">Stage</th>
                  <th className="text-left px-4 py-3">Checked</th>
                </tr>
              </thead>
              <tbody>
                {visible.map(c => {
                  const linkedin = safeUrl(c.linkedin_url);
                  const match = MATCH[c.match] || MATCH['NOT FOUND'];
                  const pr = PRIORITY_BY_ID[c.company_priority] || PRIORITY_BY_ID['3'];
                  const emails = [...extractEmails(c.found_email), ...extractEmails(c.business_email)];
                  const phones = [...extractPhones(c.found_phone), ...extractPhones(c.business_phone)];
                  const st = STAGE_BY_ID[c.stage || 'new'];
                  return (
                    <tr key={c.id} className="border-t border-white/10 hover:bg-white/5 align-top">
                      <td className="px-4 py-3 max-w-[280px]">
                        <p className="text-white font-medium">{c.name}</p>
                        <p className="text-xs text-frost-500">{c.role}</p>
                      </td>
                      <td className="px-4 py-3 max-w-[220px]">
                        <Link href={`/admin/prospects/${c.company_id}#people`} className="text-frost-500 hover:text-white">{c.company_name}</Link>
                        <div className="mt-1"><Badge className={pr.badge}>{pr.short}</Badge></div>
                      </td>
                      <td className="px-4 py-3">
                        {linkedin ? (
                          <a href={linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0A66C2] hover:bg-[#0958a8] text-white text-xs"><Linkedin size={12} /> Open</a>
                        ) : <span className="text-xs text-frost-500/70">—</span>}
                        <div className="mt-1"><Badge className={match.badge}>{c.match === 'CONFIRMED' ? 'Confirmed' : c.match === 'PROBABLE' ? 'Probable' : 'Not found'}</Badge></div>
                      </td>
                      <td className="px-4 py-3 max-w-[260px]">
                        {emails.slice(0, 2).map(e => <a key={e} href={`mailto:${e}`} className="flex items-center gap-1 text-xs text-frost-500 hover:text-white break-all"><Mail size={12} className="shrink-0" />{e}</a>)}
                        {phones.slice(0, 2).map(p => <a key={p} href={telHref(p)} className="flex items-center gap-1 text-xs text-frost-500 hover:text-white"><Phone size={12} className="shrink-0" />{p}</a>)}
                        {!emails.length && !phones.length && <span className="text-xs text-frost-500/70">{c.how_to_reach ? 'See company' : '—'}</span>}
                      </td>
                      <td className="px-4 py-3"><Badge className={st.badge}>{st.label}</Badge></td>
                      <td className="px-4 py-3">
                        <button onClick={() => toggleChecked(c)} aria-pressed={Boolean(c.profile_checked)} aria-label={`Mark ${c.name}'s profile as checked`}
                          className={`w-7 h-7 rounded-md border flex items-center justify-center ${c.profile_checked ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'border-white/15 text-transparent hover:text-frost-500'}`}>
                          <Check size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {visible.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-frost-500">No people match these filters.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AdminShell>
  );
}
