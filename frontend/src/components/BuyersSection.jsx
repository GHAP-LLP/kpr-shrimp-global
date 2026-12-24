import { FadeUp, FadeUpGrid, FadeUpItem } from '@/components/FadeUp';
import SectionLabel from '@/components/SectionLabel';
import { BUYERS, BUYERS_INTRO, BUYERS_NOTE } from '@/data/company';

// Buyer names and logos are shown with the owner's approval (24 Dec 2026).
// Each logo sits on its own white (or brand-dark) plate so it reads the same
// on any section background.
export default function BuyersSection({ number, className = 'bg-white border-t border-ice-300' }) {
  return (
    <section id="buyers" className={`py-16 md:py-24 scroll-mt-20 ${className}`} data-testid="buyers-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeUp className="mb-10">
          <SectionLabel number={number} text="Our Buyers" />
          <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900 mb-3">Working with leading buyers.</h2>
          <p className="text-frost-700 font-inter max-w-2xl">{BUYERS_INTRO}</p>
        </FadeUp>
        <FadeUpGrid className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {BUYERS.map(buyer => (
            <FadeUpItem key={buyer.name}>
              <div className="bg-ice-100 border border-ice-300 rounded-xl p-4 h-full flex flex-col" data-testid={`buyer-${buyer.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>
                <div className={`h-20 rounded-lg border border-ice-300 flex items-center justify-center px-3 mb-3 ${buyer.dark ? 'bg-[#0b2d4f]' : 'bg-white'}`}>
                  {buyer.logo ? (
                    <img src={buyer.logo} alt={`${buyer.name} logo`} loading="lazy" className="max-h-14 max-w-full w-auto object-contain" />
                  ) : (
                    <span className="font-fraunces italic text-lg text-ink-900 text-center leading-tight" aria-hidden="true">{buyer.name}</span>
                  )}
                </div>
                <p className="font-inter font-semibold text-ink-900 text-sm leading-snug">{buyer.name}</p>
                <p className="text-xs text-frost-700 font-inter leading-snug mt-1">{buyer.desc}</p>
              </div>
            </FadeUpItem>
          ))}
        </FadeUpGrid>
        <FadeUp className="mt-6">
          <p className="text-sm text-frost-700 font-inter max-w-3xl"><span className="font-semibold text-ink-900">More buyers to be listed soon.</span> {BUYERS_NOTE}</p>
        </FadeUp>
      </div>
    </section>
  );
}
