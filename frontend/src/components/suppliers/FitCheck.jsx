'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';

// "Are we a fit?" self-check on /for-suppliers. The supplier ticks what they
// already have; nothing is sent anywhere and nobody is turned away — the
// result always ends in the same "Contact us" link.
export default function FitCheck({ items }) {
  const [ticked, setTicked] = useState(() => new Set());
  const count = ticked.size;

  const toggle = title => setTicked(prev => {
    const next = new Set(prev);
    if (next.has(title)) next.delete(title); else next.add(title);
    return next;
  });

  let verdict = 'Tick what you already have in place.';
  if (count === items.length) verdict = 'You meet every point. We should talk.';
  else if (count > 0) verdict = 'A good start. Tell us where you are on the rest.';

  return (
    <div className="bg-white rounded-2xl p-6 sm:p-8 print:p-5 shadow-sm" data-testid="suppliers-fit-check">
      <p className="text-xs font-semibold tracking-[0.2em] uppercase text-neon-700 font-inter mb-2">Are we a fit?</p>
      <h3 className="font-fraunces text-2xl text-ink-900 mb-6 print:mb-4">What we look for in a supply partner.</h3>

      <ul className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-3 gap-2.5">
        {items.map(item => {
          const on = ticked.has(item.title);
          return (
            <li key={item.title}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(item.title)}
                className={`w-full h-full text-left flex items-start gap-3 rounded-xl border p-4 transition-colors ${on ? 'border-neon-700 bg-orange-50' : 'border-ice-300 bg-ice-100 hover:border-frost-500'}`}
              >
                <span className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-colors ${on ? 'bg-neon-700 border-neon-700' : 'bg-white border-frost-500'}`} aria-hidden="true">
                  {on && <Check size={14} className="text-white" strokeWidth={3} />}
                </span>
                <span>
                  <span className="block font-inter font-semibold text-ink-900 text-sm leading-snug">{item.title}</span>
                  <span className="block text-[13px] text-frost-700 font-inter leading-snug mt-0.5">{item.desc}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-4 print:hidden">
        <div className="flex-1" aria-live="polite">
          <div className="h-1.5 bg-ice-300 rounded-full overflow-hidden mb-2.5" aria-hidden="true">
            <div className="h-full bg-neon-700 rounded-full transition-all duration-300" style={{ width: `${(count / items.length) * 100}%` }} />
          </div>
          <p className="text-sm font-inter text-ink-900">
            <span className="font-semibold">{count} of {items.length}.</span> {verdict}
          </p>
        </div>
        <Link href="/contact" className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-neon-700 hover:bg-neon-800 text-white font-medium rounded-md transition-colors font-inter flex-shrink-0" data-testid="suppliers-cta-fit">
          Contact us <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
