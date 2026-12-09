'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Search, Phone, Globe, Mail, Download, Star, MapPin, AlertTriangle } from 'lucide-react';
import AdminShell from '@/components/admin/AdminShell';
import { adminFetch } from '@/lib/adminApi';
import {
  STAGES, STAGE_BY_ID, PRAWN, PRIORITY_BY_ID, Badge, LoadError, INPUT, SELECT, GHOST_BUTTON,
  extractPhones, extractEmails, telHref, safeUrl,
} from '@/components/admin/prospectUi';

const FILTER_KEY = 'admin-billingsgate-filters';
const DEFAULT_FILTERS = { search: '', prawn: '', hygiene: '', stage: '', contact: '' };

// "Stand G7 Billingsgate Market, Trafalgar Way, London, E14 5ST" -> "Stand G7"
function standOf(address = '') {
  const stand = address.split(/\s*Billingsgate/i)[0].trim();
  return stand || 'Billingsgate Market';
}

// food_hygiene_rating is stored as e.g. "5 (inspected 2026-10-07)" or "Exempt".
function hygieneScore(text = '') {
  const m = text.match(/^\s*([0-5])\b/);
  return m ? Number(m[1]) : null;
}

const HYGIENE_BADGE = {
  5: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  4: 'bg-lime-500/15 text-lime-300 border-lime-500/30',
  3: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

function HygieneBadge({ text }) {
  const score = hygieneScore(text);
  if (score === null) return <span className="text-frost-500 text-xs">{text || '—'}</span>;
  return (
    <Badge className={HYGIENE_BADGE[score] || 'bg-rose-500/15 text-rose-300 border-rose-500/30'}>
      <span title={text}>FSA {score}/5</span>
    </Badge>
  );
}

function csvCell(value) {
  const s = String(value ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadCsv(rows) {
  const header = ['Name', 'Stand', 'Address', 'Hygiene rating (FSA)', 'Google rating', 'Phone', 'Email', 'Website', 'Seafood they sell', 'Sells prawns', 'Customers', 'Stage'];
  const lines = rows.map(r => [
    r.name, standOf(r.address), r.address, r.food_hygiene_rating, r.google_rating, r.phone, r.general_email,
    r.website, r.what_they_sell, r.prawn_status, r.customers_served, STAGE_BY_ID[r.stage]?.label || r.stage,
  ].map(csvCell).join(','));
  const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'billingsgate-wholesalers.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export default function BillingsgatePage() {
  const router = useRouter();
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  useEffect(() => { try { setFilters({ ...DEFAULT_FILTERS, ...JSON.parse(sessionStorage.getItem(FILTER_KEY) || '{}') }); } catch { /* storage unavailable */ } }, []);
  useEffect(() => { try { sessionStorage.setItem(FILTER_KEY, JSON.stringify(filters)); } catch { /* storage unavailable */ } }, [filters]);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await adminFetch('/admin/market-leads?market=billingsgate');
      if (res.status === 401) { router.push('/admin/login'); return; }
      if (!res.ok) throw new Error();
      setItems((await res.json()).items || []);
    } catch {
      setFailed(true);
    }
  }, [router]);

  useEffect(() => { load(); }, [load]);

  const set = (key, value) => setFilters(f => ({ ...f, [key]: value }));

  const shown = useMemo(() => {
    if (!items) return [];
    const q = filters.search.trim().toLowerCase();
    return items.filter(i => {
      if (q && ![i.name, i.what_they_sell, i.address, i.customers_served].some(v => (v || '').toLowerCase().includes(q))) return false;
      if (filters.prawn && (i.prawn_status || 'UNKNOWN') !== filters.prawn) return false;
      if (filters.stage && (i.stage || 'new') !== filters.stage) return false;
      if (filters.hygiene) {
        const score = hygieneScore(i.food_hygiene_rating);
        if (filters.hygiene === '5' && score !== 5) return false;
        if (filters.hygiene === '4' && score !== 4) return false;
        if (filters.hygiene === 'low' && !(score !== null && score <= 3)) return false;
      }
      if (filters.contact === 'phone' && !i.phone) return false;
      if (filters.contact === 'website' && !i.website) return false;
      return true;
    }).sort((a, b) => (a.priority || '3').localeCompare(b.priority || '3') || a.name.localeCompare(b.name));
  }, [items, filters]);

  const stats = useMemo(() => {
    const list = items || [];
    return {
      total: list.length,
      prawns: list.filter(i => i.prawn_status === 'YES').length,
      phone: list.filter(i => i.phone).length,
      website: list.filter(i => i.website).length,
    };
  }, [items]);

  const filtered = Object.entries(filters).some(([k, v]) => v !== DEFAULT_FILTERS[k]);

  return (
    <AdminShell wide>
      <div className="font-inter">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="font-fraunces text-3xl text-white mb-1">Billingsgate Market wholesalers</h1>
            <p className="text-frost-500 text-sm flex items-center gap-1.5">
              <MapPin size={14} aria-hidden="true" /> Trafalgar Way, London E14 5ST · every seafood trader on the Food Standards Agency register at the market
            </p>
          </div>
          {items && items.length > 0 && (
            <button type="button" onClick={() => downloadCsv(shown)} className={GHOST_BUTTON}>
              <Download size={15} /> Download {filtered ? `${shown.length} shown` : 'all'} (CSV)
            </button>
          )}
        </div>

        {failed ? <LoadError onRetry={load} /> : !items ? (
          <div className="flex justify-center py-20"><Loader2 className="animate-spin text-frost-500" /></div>
        ) : items.length === 0 ? (
          <p className="text-frost-500 text-center py-16">No Billingsgate traders loaded yet.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              {[
                ['Traders', stats.total, () => setFilters(DEFAULT_FILTERS)],
                ['Sell prawns', stats.prawns, () => setFilters({ ...DEFAULT_FILTERS, prawn: 'YES' })],
                ['Phone number found', stats.phone, () => setFilters({ ...DEFAULT_FILTERS, contact: 'phone' })],
                ['Have a website', stats.website, () => setFilters({ ...DEFAULT_FILTERS, contact: 'website' })],
              ].map(([label, value, onClick]) => (
                <button key={label} type="button" onClick={onClick} className="text-left bg-white/5 border border-white/10 rounded-xl px-4 py-3 hover:bg-white/10 transition-colors">
                  <p className="text-2xl text-white font-semibold">{value}</p>
                  <p className="text-xs text-frost-500 uppercase tracking-wider">{label}</p>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 mb-4">
              <div className="relative flex-1 min-w-[220px]">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-frost-500" aria-hidden="true" />
                <input value={filters.search} onChange={e => set('search', e.target.value)} placeholder="Search name, seafood (e.g. tilapia, prawns) or stand" className={`${INPUT} pl-9`} aria-label="Search traders" />
              </div>
              <select value={filters.prawn} onChange={e => set('prawn', e.target.value)} className={SELECT} aria-label="Prawns">
                <option value="">Prawns: any</option>
                <option value="YES">Sell prawns</option>
                <option value="UNKNOWN">Prawns unknown</option>
                <option value="NO">No prawns</option>
              </select>
              <select value={filters.hygiene} onChange={e => set('hygiene', e.target.value)} className={SELECT} aria-label="Hygiene rating">
                <option value="">Hygiene: any</option>
                <option value="5">5 — very good</option>
                <option value="4">4 — good</option>
                <option value="low">3 or below</option>
              </select>
              <select value={filters.contact} onChange={e => set('contact', e.target.value)} className={SELECT} aria-label="Contact details">
                <option value="">Contact: any</option>
                <option value="phone">Has phone</option>
                <option value="website">Has website</option>
              </select>
              <select value={filters.stage} onChange={e => set('stage', e.target.value)} className={SELECT} aria-label="Stage">
                <option value="">Any stage</option>
                {STAGES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>

            <p className="text-xs text-frost-500 mb-3">
              Showing {shown.length} of {items.length}
              {filtered && <> · <button type="button" onClick={() => setFilters(DEFAULT_FILTERS)} className="text-neon-500 hover:underline">Clear filters</button></>}
              {' '}· Click a name to log calls, notes and next steps.
            </p>

            <div className="bg-white/5 border border-white/10 rounded-xl overflow-x-auto">
              <table className="w-full text-sm min-w-[980px]">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-frost-500 border-b border-white/10">
                    <th className="px-4 py-3 font-medium">Trader</th>
                    <th className="px-4 py-3 font-medium">Rating</th>
                    <th className="px-4 py-3 font-medium">Phone</th>
                    <th className="px-4 py-3 font-medium">Website / email</th>
                    <th className="px-4 py-3 font-medium w-[34%]">Seafood they sell</th>
                    <th className="px-4 py-3 font-medium">Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {shown.map(item => {
                    const phones = extractPhones(item.phone || '');
                    const emails = extractEmails(item.general_email || '');
                    const site = safeUrl(item.website || '');
                    const prawn = PRAWN[item.prawn_status] || PRAWN.UNKNOWN;
                    const stage = STAGE_BY_ID[item.stage] || STAGE_BY_ID.new;
                    const priority = PRIORITY_BY_ID[item.priority];
                    const oldContact = /2015/.test(item.phone || '');
                    return (
                      <tr key={item.id} className="align-top hover:bg-white/[0.03]">
                        <td className="px-4 py-3">
                          <Link href={`/admin/prospects/${item.id}`} className="text-white font-medium hover:underline">{item.name}</Link>
                          <p className="text-xs text-frost-500 mt-0.5" title={item.address}>{standOf(item.address)}</p>
                          {item.priority === '1' && <Badge className={`${priority.badge} mt-1.5`}>Top lead</Badge>}
                          {item.red_flags && (
                            <p className="flex gap-1 text-xs text-amber-300 mt-1.5 max-w-[240px]">
                              <AlertTriangle size={12} className="shrink-0 mt-0.5" aria-hidden="true" /> {item.red_flags}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 space-y-1.5">
                          <HygieneBadge text={item.food_hygiene_rating} />
                          {item.google_rating && (
                            <p className="flex items-center gap-1 text-xs text-frost-500 whitespace-nowrap" title="Google rating">
                              <Star size={12} className="text-amber-300" aria-hidden="true" /> {item.google_rating}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {phones.length ? phones.map(p => (
                            <a key={p} href={telHref(p)} className="flex items-center gap-1.5 text-white hover:text-neon-500 whitespace-nowrap">
                              <Phone size={13} aria-hidden="true" /> {p}
                            </a>
                          )) : <span className="text-frost-500 text-xs">{item.phone || 'Not found — visit the stand'}</span>}
                          {phones.length > 0 && oldContact && <p className="text-[11px] text-frost-500 mt-1">From 2015 market list — may be out of date</p>}
                        </td>
                        <td className="px-4 py-3 space-y-1">
                          {site && (
                            <a href={site} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-white hover:text-neon-500 break-all">
                              <Globe size={13} className="shrink-0" aria-hidden="true" /> {site.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
                            </a>
                          )}
                          {emails.map(e => (
                            <a key={e} href={`mailto:${e}`} className="flex items-center gap-1.5 text-frost-500 hover:text-white break-all text-xs">
                              <Mail size={12} className="shrink-0" aria-hidden="true" /> {e}
                            </a>
                          ))}
                          {!site && !emails.length && <span className="text-frost-500 text-xs">None found</span>}
                        </td>
                        <td className="px-4 py-3">
                          <Badge className={prawn.badge}>{prawn.label}</Badge>
                          <p className="text-frost-500 text-xs mt-1.5 line-clamp-3" title={item.what_they_sell}>{item.what_they_sell || '—'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge className={stage.badge}>{stage.label}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                  {shown.length === 0 && (
                    <tr><td colSpan={6} className="px-4 py-10 text-center text-frost-500">No traders match these filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-frost-500 mt-3">
              Hygiene ratings are from the Food Standards Agency register; Google ratings are as shown in search results when researched and may have changed.
            </p>
          </>
        )}
      </div>
    </AdminShell>
  );
}
