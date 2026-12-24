import { BadgeCheck, Clock } from 'lucide-react';

// Plain-text certification card. Replaces the round seal graphics, which were
// our own drawings rather than the schemes' marks: a card stating the standard,
// grade and expiry is the more credible thing to show a compliance team.
export default function CertCard({ cert, testId, className = 'bg-white' }) {
  const held = cert.status === 'held';
  return (
    <div className={`${className} border border-ice-300 rounded-xl p-5 h-full flex items-start gap-3`} data-testid={testId}>
      {held ? (
        <BadgeCheck size={20} className="text-neon-700 flex-shrink-0 mt-0.5" aria-hidden="true" />
      ) : (
        <Clock size={20} className="text-frost-700 flex-shrink-0 mt-0.5" aria-hidden="true" />
      )}
      <div className="min-w-0">
        <p className="font-inter font-semibold text-ink-900 text-sm leading-snug">{cert.name}</p>
        <p className="text-xs text-frost-700 font-inter mt-0.5">{cert.sub}{held ? '' : ' · In progress'}</p>
        {cert.badge && <p className="text-[11px] text-ink-900 font-mono mt-2 leading-relaxed">{cert.badge}</p>}
      </div>
    </div>
  );
}
