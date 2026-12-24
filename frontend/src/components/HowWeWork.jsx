import { FadeUp, FadeUpGrid, FadeUpItem } from '@/components/FadeUp';
import SectionLabel from '@/components/SectionLabel';
import { WORK_STEPS, WORK_INTRO, SUPPLY_STATS } from '@/data/company';

// "From enquiry to shipment" — the four-step process from the company profile.
export default function HowWeWork({ number, className = 'bg-ice-100 border-t border-ice-300' }) {
  return (
    <section id="how-we-work" className={`py-16 md:py-24 scroll-mt-20 ${className}`} data-testid="how-we-work-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeUp className="mb-10">
          <SectionLabel number={number} text="From Enquiry to Shipment" />
          <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900 mb-3">How we work with you.</h2>
          <p className="text-frost-700 font-inter max-w-2xl">{WORK_INTRO}</p>
        </FadeUp>
        <FadeUpGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {WORK_STEPS.map(s => (
            <FadeUpItem key={s.step}>
              <div className="bg-white border border-ice-300 border-t-2 border-t-neon-700 rounded-xl p-6 h-full shadow-sm" data-testid={`work-step-${s.step}`}>
                <div className="w-9 h-9 bg-neon-700 text-white rounded-md flex items-center justify-center font-fraunces text-lg mb-4" aria-hidden="true">{s.step}</div>
                <h3 className="font-fraunces text-lg text-ink-900 mb-2"><span className="sr-only">Step {s.step}: </span>{s.title}</h3>
                <p className="text-sm text-frost-700 leading-relaxed font-inter">{s.desc}</p>
              </div>
            </FadeUpItem>
          ))}
        </FadeUpGrid>
        <FadeUp className="mt-6">
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-frost-700 rounded-xl overflow-hidden">
            {SUPPLY_STATS.map(stat => (
              <div key={stat.label} className="bg-frost-900 px-5 py-6 text-center flex flex-col-reverse">
                <dt className="text-[11px] uppercase tracking-widest text-frost-500 font-inter">{stat.label}</dt>
                <dd className="font-fraunces text-3xl text-neon-500 mb-1">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </FadeUp>
      </div>
    </section>
  );
}
