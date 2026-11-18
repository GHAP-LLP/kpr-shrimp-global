// Shared labels and badge colours for the admin prospects screens.
// Class strings are literal so Tailwind's JIT picks them up.

export const STAGES = [
  { id: 'new', label: 'New', badge: 'bg-white/10 text-frost-500 border-white/15' },
  { id: 'researching', label: 'Researching', badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  { id: 'contacted', label: 'Contacted', badge: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
  { id: 'replied', label: 'Replied', badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30' },
  { id: 'meeting', label: 'Meeting', badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30' },
  { id: 'sample_sent', label: 'Sample sent', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  { id: 'quoted', label: 'Quoted', badge: 'bg-orange-500/15 text-orange-300 border-orange-500/30' },
  { id: 'won', label: 'Won', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  { id: 'lost', label: 'Lost', badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
  { id: 'not_a_fit', label: 'Not a fit', badge: 'bg-white/5 text-frost-500/70 border-white/10' },
];
export const STAGE_BY_ID = Object.fromEntries(STAGES.map(s => [s.id, s]));
export const CLOSED_STAGES = new Set(['won', 'lost', 'not_a_fit']);

export const PRIORITIES = [
  { id: '1', label: 'Pursue first', short: 'P1', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  { id: '2', label: 'Worth pursuing', short: 'P2', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  { id: '3', label: 'Low priority', short: 'P3', badge: 'bg-white/10 text-frost-500 border-white/15' },
  { id: '4', label: 'Drop', short: 'P4', badge: 'bg-rose-500/10 text-rose-300/80 border-rose-500/20' },
  { id: '5', label: 'Longlist (not yet researched)', short: 'LL', badge: 'bg-white/5 text-frost-500/80 border-white/10' },
];
export const PRIORITY_BY_ID = Object.fromEntries(PRIORITIES.map(p => [p.id, p]));

export const PRAWN = {
  YES: { label: 'Stocks prawns', badge: 'bg-neon-500/20 text-neon-500 border-neon-500/30' },
  NO: { label: 'No prawns', badge: 'bg-white/5 text-frost-500/70 border-white/10' },
  UNKNOWN: { label: 'Unknown', badge: 'bg-white/5 text-frost-500 border-white/10' },
};

export const MATCH = {
  CONFIRMED: { label: 'LinkedIn confirmed', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  PROBABLE: { label: 'LinkedIn probable', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  'NOT FOUND': { label: 'No LinkedIn match', badge: 'bg-white/5 text-frost-500 border-white/10' },
};

export const ACTIVITY_KINDS = [
  { id: 'call', label: 'Call' },
  { id: 'email', label: 'Email' },
  { id: 'linkedin', label: 'LinkedIn message' },
  { id: 'meeting', label: 'Meeting' },
  { id: 'sample', label: 'Sample sent' },
  { id: 'quote', label: 'Quote sent' },
  { id: 'note', label: 'Note' },
];

export const INPUT = 'w-full px-3 py-2 text-sm bg-white/5 border border-white/10 rounded-md text-white placeholder-frost-500/60 font-inter focus:outline-none focus:ring-2 focus:ring-neon-500 focus:border-transparent';
export const SELECT = 'px-3 py-2 text-sm bg-frost-900 border border-white/15 rounded-md text-white font-inter focus:outline-none focus:ring-2 focus:ring-neon-500';
export const BUTTON = 'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-md bg-neon-700 hover:bg-neon-800 text-white transition-colors font-inter disabled:opacity-50 disabled:cursor-not-allowed';
export const GHOST_BUTTON = 'inline-flex items-center justify-center gap-2 px-3 py-2 text-sm rounded-md border border-white/15 text-frost-500 hover:text-white hover:bg-white/5 transition-colors font-inter';

export function Badge({ className = '', children }) {
  return <span className={`inline-flex items-center px-2 py-0.5 rounded border text-xs font-inter whitespace-nowrap ${className}`}>{children}</span>;
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function isOverdue(item) {
  return Boolean(item.next_action_date) && item.next_action_date <= todayIso() && !CLOSED_STAGES.has(item.stage);
}

export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Pull every phone number / email / URL out of a free-text research field so
// they can be shown as tap-to-call / tap-to-email links.
export function extractPhones(text = '') {
  const found = text.match(/(?:\+44\s?\(?0?\)?\s?|0)\d[\d\s]{8,12}\d/g) || [];
  return [...new Set(found.map(p => p.replace(/\s+/g, ' ').trim()))];
}
export function extractEmails(text = '') {
  return [...new Set(text.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) || [])];
}
export function extractUrls(text = '') {
  return [...new Set((text.match(/https?:\/\/[^\s,;)\]]+/g) || []).map(u => u.replace(/[.]+$/, '')))];
}
export function telHref(phone) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}
export function safeUrl(url = '') {
  const u = url.trim().split(/\s/)[0];
  if (/^https?:\/\//i.test(u)) return u;
  if (/^[\w-]+(\.[\w-]+)+/.test(u)) return `https://${u}`;
  return '';
}

export function LoadError({ onRetry }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-10 text-center" role="alert">
      <p className="text-white font-inter mb-1">Couldn't load this from the server.</p>
      <p className="text-frost-500 text-sm font-inter mb-5">The backend may be waking up (this can take up to a minute). Try again shortly.</p>
      <button onClick={onRetry} className={BUTTON}>Try again</button>
    </div>
  );
}
