'use client';

import { useState } from 'react';

// The four steps on /for-suppliers. All four are always readable (so the page
// prints as it reads); pointing at, focusing or tapping a step lights it and
// fills the line up to it.
export default function SupplierSteps({ steps }) {
  const [active, setActive] = useState(0);

  return (
    <div data-testid="suppliers-steps-track">
      <div className="hidden lg:block relative h-1 bg-ice-300 rounded-full mb-8 print:hidden" aria-hidden="true">
        <div
          className="absolute inset-y-0 left-0 bg-neon-700 rounded-full transition-all duration-500"
          style={{ width: `${((active + 0.5) / steps.length) * 100}%` }}
        />
      </div>
      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4 gap-4">
        {steps.map((s, i) => {
          const on = i === active;
          const done = i < active;
          return (
            <li key={s.step}>
              <button
                type="button"
                aria-current={on ? 'step' : undefined}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                data-testid={`suppliers-step-${s.step}`}
                className={`w-full h-full text-left rounded-xl border p-6 print:p-4 print:shadow-none transition-all duration-300 ${on ? 'bg-frost-900 border-frost-900 shadow-lg lg:-translate-y-1' : 'bg-white border-ice-300'}`}
              >
                <span className={`w-10 h-10 rounded-full flex items-center justify-center font-fraunces text-lg mb-4 transition-colors ${on || done ? 'bg-neon-700 text-white' : 'bg-ice-300 text-ink-900'}`} aria-hidden="true">{s.step}</span>
                <span className={`block font-fraunces text-lg mb-1.5 transition-colors ${on ? 'text-white' : 'text-ink-900'}`}><span className="sr-only">Step {s.step}: </span>{s.title}</span>
                <span className={`block text-sm leading-relaxed font-inter transition-colors ${on ? 'text-white/80' : 'text-frost-700'}`}>{s.desc}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
