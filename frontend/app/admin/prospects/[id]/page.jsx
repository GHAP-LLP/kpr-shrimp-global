'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Loader2, Phone, Mail, Globe, Linkedin, Check, ChevronDown, ChevronUp, AlertTriangle,
  Target, CalendarClock, ExternalLink, MessageSquare,
} from 'lucide-react';
import AdminShell from '@/components/admin/AdminShell';
import Markdown from '@/components/admin/Markdown';
import { adminFetch } from '@/lib/adminApi';
import {
  STAGES, STAGE_BY_ID, PRIORITIES, PRAWN, MATCH, ACTIVITY_KINDS, Badge, LoadError, INPUT, SELECT, BUTTON, GHOST_BUTTON,
  isOverdue, formatDate, extractPhones, extractEmails, extractUrls, telHref, safeUrl,
} from '@/components/admin/prospectUi';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'people', label: 'People' },
  { id: 'brief', label: 'Account brief' },
  { id: 'details', label: 'All research' },
];

const DETAIL_FIELDS = [
  ['what_they_sell', 'What they sell'], ['seafood_brands_origins', 'Seafood brands and origins'],
  ['customers_served', 'Customers served'], ['delivery_area', 'Delivery area'], ['size_indicators', 'Size'],
  ['buying_structure', 'How buying works'], ['how_to_become_supplier', 'How to become a supplier'],
  ['certifications', 'Certifications held or required'], ['current_suppliers_known', 'Known current suppliers'],
  ['recent_news', 'Recent news'], ['trading_names', 'Trading names'], ['legal_form', 'Legal form'],
  ['outreach_eligibility', 'UK email rules'], ['companies_house_no', 'Companies House number'],
  ['incorporated', 'Incorporated'], ['sic_codes', 'SIC codes'], ['food_hygiene_rating', 'Food hygiene rating'], ['google_rating', 'Google rating'],
  ['opening_hours', 'Opening hours'], ['address', 'Address'], ['postcode', 'Postcode'], ['confidence', 'How reliable this research is'],
];

function Section({ title, icon: Icon, tone = 'default', children }) {
  if (!children) return null;
  const tones = {
    default: 'bg-white/5 border-white/10',
    highlight: 'bg-neon-500/10 border-neon-500/30',
    warning: 'bg-amber-500/10 border-amber-500/30',
  };
  return (
    <div className={`rounded-xl border p-5 ${tones[tone]}`}>
      <h3 className="flex items-center gap-2 text-xs uppercase tracking-wider text-frost-500 font-inter mb-2">{Icon && <Icon size={14} />}{title}</h3>
      <div className="text-sm text-white/90 font-inter whitespace-pre-wrap leading-relaxed">{children}</div>
    </div>
  );
}

function LinkList({ text }) {
  const urls = extractUrls(text);
  if (!urls.length) return <span className="text-frost-500">{text}</span>;
  return (
    <ul className="space-y-1">
      {urls.map(u => (
        <li key={u}><a href={u} target="_blank" rel="noopener noreferrer" className="text-neon-500 hover:underline break-all text-sm">{u.replace(/^https?:\/\/(www\.)?/, '')}</a></li>
      ))}
    </ul>
  );
}

function ContactCard({ contact, onSaved }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    stage: contact.stage || 'new', found_email: contact.found_email || '', found_phone: contact.found_phone || '',
    user_notes: contact.user_notes || '', profile_checked: Boolean(contact.profile_checked),
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const match = MATCH[contact.match] || MATCH['NOT FOUND'];
  const linkedin = safeUrl(contact.linkedin_url);
  const emails = [...extractEmails(contact.business_email), ...extractEmails(form.found_email)];
  const phones = [...extractPhones(contact.business_phone), ...extractPhones(form.found_phone)];

  const save = async () => {
    setSaving(true); setError('');
    try {
      const res = await adminFetch(`/admin/prospect-contacts/${encodeURIComponent(contact.id)}`, { method: 'PATCH', body: JSON.stringify(form) });
      if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 2000); onSaved?.(await res.json()); } else setError('Not saved. Try again.');
    } catch {
      setError('Not saved. Try again.');
    }
    setSaving(false);
  };

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-5" id={`contact-${contact.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-white font-medium font-inter">{contact.name}</p>
          <p className="text-sm text-frost-500 font-inter">{contact.role}</p>
          {contact.linkedin_headline && <p className="text-xs text-frost-500/80 font-inter mt-1">LinkedIn: “{contact.linkedin_headline}”{contact.location_shown ? ` · ${contact.location_shown}` : ''}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge className={match.badge}>{match.label}</Badge>
          {form.profile_checked && <Badge className="bg-emerald-500/10 text-emerald-300 border-emerald-500/30"><Check size={11} className="mr-1" />Profile checked</Badge>}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mt-4">
        {linkedin && <a href={linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0A66C2] hover:bg-[#0958a8] text-white text-xs font-inter"><Linkedin size={13} /> Open LinkedIn</a>}
        {emails.map(e => <a key={e} href={`mailto:${e}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/15 text-xs text-white hover:bg-white/10 font-inter"><Mail size={13} /> {e}</a>)}
        {phones.map(p => <a key={p} href={telHref(p)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/15 text-xs text-white hover:bg-white/10 font-inter"><Phone size={13} /> {p}</a>)}
      </div>

      {contact.how_to_reach && <p className="text-sm text-white/90 font-inter mt-4"><span className="text-frost-500">Best way to reach: </span>{contact.how_to_reach}</p>}

      <button onClick={() => setOpen(o => !o)} className="mt-4 inline-flex items-center gap-1 text-xs text-neon-500 hover:underline font-inter">
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />} {open ? 'Hide' : 'Show'} background and your notes
      </button>

      {open && (
        <div className="mt-4 space-y-4">
          {[['career_history', 'Career history'], ['other_directorships', 'Other directorships'], ['interests', 'Public quotes and professional interests'], ['notes', 'Research notes and doubts'], ['match_detail', 'Why this LinkedIn match']].map(([k, label]) => contact[k] ? (
            <div key={k}>
              <p className="text-xs uppercase tracking-wider text-frost-500 font-inter mb-1">{label}</p>
              <p className="text-sm text-white/90 font-inter whitespace-pre-wrap leading-relaxed">{contact[k]}</p>
            </div>
          ) : null)}
          {contact.other_links && <div><p className="text-xs uppercase tracking-wider text-frost-500 font-inter mb-1">Other professional links</p><LinkList text={contact.other_links} /></div>}

          <div className="border-t border-white/10 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block"><span className="block text-xs text-frost-500 font-inter mb-1">Email you found</span>
              <input value={form.found_email} onChange={e => setForm({ ...form, found_email: e.target.value })} className={INPUT} placeholder="e.g. from Apollo or a business card" /></label>
            <label className="block"><span className="block text-xs text-frost-500 font-inter mb-1">Phone you found</span>
              <input value={form.found_phone} onChange={e => setForm({ ...form, found_phone: e.target.value })} className={INPUT} /></label>
            <label className="block sm:col-span-2"><span className="block text-xs text-frost-500 font-inter mb-1">Your notes on this person</span>
              <textarea value={form.user_notes} onChange={e => setForm({ ...form, user_notes: e.target.value })} rows={3} className={INPUT} placeholder="What they posted about, shared connections, what they said on the phone…" /></label>
            <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
              <select value={form.stage} onChange={e => setForm({ ...form, stage: e.target.value })} className={SELECT} aria-label="Contact stage">
                {STAGES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
              <label className="flex items-center gap-2 text-sm text-frost-500 font-inter cursor-pointer">
                <input type="checkbox" checked={form.profile_checked} onChange={e => setForm({ ...form, profile_checked: e.target.checked })} className="w-4 h-4 accent-[#C2410C]" />
                I've checked their profile
              </label>
              <button onClick={save} disabled={saving} className={BUTTON}>{saving ? <Loader2 size={14} className="animate-spin" /> : saved ? <Check size={14} /> : null}{saved ? 'Saved' : 'Save'}</button>
              {error && <span className="text-sm text-rose-300 font-inter" role="alert">{error}</span>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProspectDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const [plan, setPlan] = useState({ next_action: '', next_action_date: '', notes: '' });
  const [savingPlan, setSavingPlan] = useState(false);
  const [planSaved, setPlanSaved] = useState(false);
  const [activity, setActivity] = useState({ kind: 'call', text: '' });
  const [logging, setLogging] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saveError, setSaveError] = useState('');

  const apply = d => { setDoc(d); setPlan({ next_action: d.next_action || '', next_action_date: d.next_action_date || '', notes: d.notes || '' }); };

  const load = useCallback(async () => {
    setLoading(true); setFailed(false);
    try {
      const res = await adminFetch(`/admin/prospects/${encodeURIComponent(id)}`);
      if (res.status === 401) { router.push('/admin/login'); return; }
      if (res.ok) apply(await res.json());
      else if (res.status !== 404) setFailed(true);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }, [id, router]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const h = window.location.hash.slice(1); if (TABS.some(t => t.id === h)) setTab(h); }, []);

  const patch = async body => {
    setSaveError('');
    try {
      const res = await adminFetch(`/admin/prospects/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) });
      if (res.ok) { apply(await res.json()); return true; }
      if (res.status === 401) { router.push('/admin/login'); return false; }
    } catch { /* network error, reported below */ }
    setSaveError('Not saved. Check your connection and try again.');
    return false;
  };

  const savePlan = async () => {
    setSavingPlan(true);
    const ok = await patch(plan);
    setSavingPlan(false);
    if (ok) { setPlanSaved(true); setTimeout(() => setPlanSaved(false), 2000); }
  };

  const logActivity = async e => {
    e.preventDefault();
    if (!activity.text.trim()) return;
    setLogging(true); setSaveError('');
    try {
      const res = await adminFetch(`/admin/prospects/${encodeURIComponent(id)}/activity`, { method: 'POST', body: JSON.stringify(activity) });
      if (res.ok) { apply(await res.json()); setActivity({ kind: activity.kind, text: '' }); } else setSaveError('Not saved. Check your connection and try again.');
    } catch {
      setSaveError('Not saved. Check your connection and try again.');
    }
    setLogging(false);
  };

  if (loading) return <AdminShell wide><div className="flex justify-center py-24"><Loader2 className="animate-spin text-frost-500" size={28} /></div></AdminShell>;
  if (failed) return <AdminShell wide><LoadError onRetry={load} /></AdminShell>;
  if (!doc) return <AdminShell wide><p className="text-frost-500 font-inter py-24 text-center">Company not found. <Link href="/admin/prospects" className="text-neon-500 underline">Back to prospects</Link></p></AdminShell>;

  const phones = extractPhones(doc.phone);
  const emails = extractEmails(doc.general_email);
  const website = safeUrl(doc.website);
  const prawn = PRAWN[doc.prawn_status] || PRAWN.UNKNOWN;
  const contacts = doc.contacts || [];
  const overdue = isOverdue(doc);

  return (
    <AdminShell wide>
      <Link href="/admin/prospects" className="inline-flex items-center gap-2 text-sm text-frost-500 hover:text-white transition-colors font-inter mb-5"><ArrowLeft size={16} /> All prospects</Link>

      {/* Header */}
      <div className="bg-white/5 border border-white/10 rounded-xl p-5 sm:p-6 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-fraunces text-2xl sm:text-3xl text-white mb-1">{doc.name}</h1>
            <p className="text-frost-500 text-sm font-inter">{[doc.segment, doc.town].filter(Boolean).join(' · ')}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <Badge className={prawn.badge}>{prawn.label}</Badge>
              {doc.source_type === 'billingsgate' && <Badge className="bg-white/5 text-frost-500 border-white/10">Billingsgate Market trader</Badge>}
              {doc.source_type === 'longlist' && <Badge className="bg-white/5 text-frost-500 border-white/10">Longlist: not yet researched</Badge>}
              {doc.based_in_area && <Badge className="bg-white/5 text-frost-500 border-white/10">Based in Bucks / MK</Badge>}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="block"><span className="block text-xs text-frost-500 font-inter mb-1">Stage</span>
              <select value={doc.stage || 'new'} onChange={e => patch({ stage: e.target.value })} className={`${SELECT} min-w-[150px]`}>
                {STAGES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select></label>
            <label className="block"><span className="block text-xs text-frost-500 font-inter mb-1">Priority</span>
              <select value={doc.priority || '3'} onChange={e => patch({ priority: e.target.value })} className={`${SELECT} min-w-[150px]`}>
                {PRIORITIES.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select></label>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-5">
          {phones.map(p => <a key={p} href={telHref(p)} className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-neon-700 hover:bg-neon-800 text-white text-sm font-inter"><Phone size={14} /> {p}</a>)}
          {emails.map(e => <a key={e} href={`mailto:${e}`} className={GHOST_BUTTON}><Mail size={14} /> {e}</a>)}
          {website && <a href={website} target="_blank" rel="noopener noreferrer" className={GHOST_BUTTON}><Globe size={14} /> Website</a>}
          <button onClick={() => setTab('people')} className={GHOST_BUTTON}><Linkedin size={14} /> {contacts.length} people</button>
        </div>
        {(doc.phone && phones.length === 0) && <p className="text-xs text-frost-500 font-inter mt-3">Phone: {doc.phone}</p>}
        {saveError && <p className="text-sm text-rose-300 font-inter mt-3" role="alert">{saveError}</p>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main column */}
        <div className="lg:col-span-2 min-w-0">
          <div className="flex gap-1 border-b border-white/10 mb-5 overflow-x-auto" role="tablist">
            {TABS.map(t => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
                className={`px-4 py-2.5 text-sm font-inter border-b-2 -mb-px whitespace-nowrap ${tab === t.id ? 'border-neon-500 text-white' : 'border-transparent text-frost-500 hover:text-white'}`}>
                {t.label}{t.id === 'people' ? ` (${contacts.length})` : ''}
              </button>
            ))}
          </div>

          {tab === 'overview' && (
            <div className="space-y-4">
              <Section title="Sales angle" icon={Target} tone="highlight">{doc.sales_angle}</Section>
              <Section title="Frozen prawn evidence">{doc.frozen_prawn_evidence}</Section>
              <Section title="Red flags" icon={AlertTriangle} tone="warning">{doc.red_flags}</Section>
              <Section title="How buying works">{doc.buying_structure}</Section>
              <Section title="How to become a supplier">{doc.how_to_become_supplier}</Section>
              <Section title="What they sell">{doc.what_they_sell}</Section>
              {!doc.sales_angle && !doc.what_they_sell && (
                <p className="text-sm text-frost-500 font-inter">No research yet for this company. Add notes on the right as you learn more.</p>
              )}
            </div>
          )}

          {tab === 'people' && (
            <div className="space-y-4">
              {contacts.length === 0 && <p className="text-sm text-frost-500 font-inter">No named people yet.</p>}
              {contacts.map(c => <ContactCard key={c.id} contact={c} />)}
            </div>
          )}

          {tab === 'brief' && (
            doc.dossier_md
              ? <div className="bg-white/5 border border-white/10 rounded-xl p-5 sm:p-7"><Markdown source={doc.dossier_md} /></div>
              : <p className="text-sm text-frost-500 font-inter">No account brief for this company yet. Briefs exist for the priority 1 companies.</p>
          )}

          {tab === 'details' && (
            <div className="bg-white/5 border border-white/10 rounded-xl divide-y divide-white/10">
              {DETAIL_FIELDS.filter(([k]) => doc[k]).map(([k, label]) => (
                <div key={k} className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-5 py-3">
                  <dt className="text-xs uppercase tracking-wider text-frost-500 font-inter pt-0.5">{label}</dt>
                  <dd className="sm:col-span-2 text-sm text-white/90 font-inter whitespace-pre-wrap">{doc[k]}</dd>
                </div>
              ))}
              {doc.social_links && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-5 py-3">
                  <dt className="text-xs uppercase tracking-wider text-frost-500 font-inter pt-0.5">Social pages</dt>
                  <dd className="sm:col-span-2"><LinkList text={doc.social_links} /></dd>
                </div>
              )}
              {doc.sources?.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-5 py-3">
                  <dt className="text-xs uppercase tracking-wider text-frost-500 font-inter pt-0.5">Sources</dt>
                  <dd className="sm:col-span-2"><LinkList text={doc.sources.join(' ')} /></dd>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Side column */}
        <div className="space-y-6">
          <div className="bg-white/5 border border-white/10 rounded-xl p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white font-inter mb-3"><CalendarClock size={16} /> Next step</h2>
            {overdue && <p className="text-xs text-rose-300 font-inter mb-2">Due {formatDate(doc.next_action_date)}</p>}
            <input value={plan.next_action} onChange={e => setPlan({ ...plan, next_action: e.target.value })} className={`${INPUT} mb-2`} placeholder="e.g. Call Mel about samples" aria-label="Next action" />
            <input type="date" value={plan.next_action_date} onChange={e => setPlan({ ...plan, next_action_date: e.target.value })} className={`${INPUT} mb-3 [color-scheme:dark]`} aria-label="Next action date" />
            <label className="block text-xs text-frost-500 font-inter mb-1" htmlFor="company-notes">Your notes on this company</label>
            <textarea id="company-notes" value={plan.notes} onChange={e => setPlan({ ...plan, notes: e.target.value })} rows={5} className={`${INPUT} mb-3`} />
            <button onClick={savePlan} disabled={savingPlan} className={`${BUTTON} w-full`}>{savingPlan ? <Loader2 size={14} className="animate-spin" /> : planSaved ? <Check size={14} /> : null}{planSaved ? 'Saved' : 'Save'}</button>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white font-inter mb-3"><MessageSquare size={16} /> Activity</h2>
            <form onSubmit={logActivity} className="space-y-2 mb-4">
              <select value={activity.kind} onChange={e => setActivity({ ...activity, kind: e.target.value })} className={`${SELECT} w-full`} aria-label="Activity type">
                {ACTIVITY_KINDS.map(k => <option key={k.id} value={k.id}>{k.label}</option>)}
              </select>
              <textarea value={activity.text} onChange={e => setActivity({ ...activity, text: e.target.value })} rows={3} className={INPUT} placeholder="What happened?" aria-label="Activity details" />
              <button type="submit" disabled={logging || !activity.text.trim()} className={`${GHOST_BUTTON} w-full`}>{logging && <Loader2 size={14} className="animate-spin" />} Log it</button>
              <p className="text-[11px] text-frost-500/80 font-inter">Logging a call, email or message moves a new prospect to “Contacted”.</p>
            </form>
            <ol className="space-y-3">
              {(doc.activity || []).map(a => (
                <li key={a.id} className="border-l-2 border-white/15 pl-3">
                  <p className="text-xs text-frost-500 font-inter">{(ACTIVITY_KINDS.find(k => k.id === a.kind) || {}).label} · {formatDate(a.at)}</p>
                  <p className="text-sm text-white/90 font-inter whitespace-pre-wrap">{a.text}</p>
                </li>
              ))}
              {!(doc.activity || []).length && <li className="text-xs text-frost-500 font-inter">Nothing logged yet.</li>}
            </ol>
          </div>

          {doc.social_links && (
            <div className="bg-white/5 border border-white/10 rounded-xl p-5">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white font-inter mb-3"><ExternalLink size={16} /> Their social pages</h2>
              <LinkList text={doc.social_links} />
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
