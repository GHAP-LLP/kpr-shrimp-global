import Link from 'next/link';
import {
  ArrowRight, ArrowDown, Network, Landmark, ScanSearch, Users, FileCheck,
  CalendarRange, BadgeCheck, Clock, Mail, MapPin,
} from 'lucide-react';
import { buildMetadata } from '@/lib/metadata';
import SectionLabel from '@/components/SectionLabel';
import SupplyMap from '@/components/suppliers/SupplyMap';
import FitCheck from '@/components/suppliers/FitCheck';
import SupplierSteps from '@/components/suppliers/SupplierSteps';
import { CERTIFICATIONS } from '@/data/certifications';
import { BUYERS } from '@/data/company';
import { BRAND_IMGS } from '@/data/images';
import { IMG } from '@/data/products';

// Supplier-facing profile of Indo Aquatic Ltd (director's brief, Dec 2026):
// a page to hand to producers and packers in other countries. It is about
// IAL itself — its markets, buyer network, range, traceability and standards
// — and deliberately says nothing about the group's factories.
//
// Built to be looked at, not read: the interactive supply map carries the
// story and every other section is held to a line or two per item. Keep it
// that way when adding to it.
//
// Unlisted on purpose: no nav or footer link, not in the sitemap, noindex.
// It is shared by direct link. No scroll-reveal animations here, so nothing
// is invisible when the page is printed to PDF (see the @media print block
// in src/index.css).
//
// The naming rule in src/data/company.js applies: no group, company or
// family names and no certificate numbers.
export const metadata = {
  ...buildMetadata({
    title: 'For Suppliers',
    description: 'Supply the UK, Europe and North America through Indo Aquatic Ltd — a UK-registered seafood supplier with an established buyer network, full traceability and group backing.',
    path: '/for-suppliers',
  }),
  robots: { index: false, follow: false },
};

const STATS = [
  { value: 'UK', label: 'Registered company' },
  { value: '10+', label: 'Years of group export' },
  { value: '4', label: 'Trade sectors' },
  { value: '3', label: 'Western markets' },
];

const RANGE = [
  { title: 'Frozen raw prawns', desc: 'Vannamei and Black Tiger · IQF or block', img: IMG.frozenRaw },
  { title: 'Cooked prawns', desc: 'Peeled, tail-on or tail-off · IQF', img: IMG.cooked },
  { title: 'Value-added prawns', desc: 'Breaded, tempura, wrapped · par-fried', img: IMG.breadedButterfly },
  { title: 'Wider frozen seafood', desc: 'Cuttlefish, squid, fin-fish and more', img: '/images/widerRange.jpg' },
];

const WHY = [
  { icon: Network, title: 'Buyer network', desc: 'Retail, foodservice, processors and wholesale across three Western markets.' },
  { icon: Landmark, title: 'Group strength', desc: 'Backed by an established, financially strong family seafood group.' },
  { icon: ScanSearch, title: 'Traceability', desc: 'Every lot carries its chain of custody from source to buyer.' },
  { icon: CalendarRange, title: 'Planned programmes', desc: 'Supply programmes, not spot buying, so you can plan production.' },
  { icon: FileCheck, title: 'Buyer-ready paperwork', desc: 'Specs, labelling, health certificates and certification records, managed with you.' },
  { icon: Users, title: 'UK-based team', desc: 'Your product represented in the buyer’s own market and time zone.' },
];

const LOOK_FOR = [
  { title: 'Third-party certification', desc: 'BAP, ASC or BRCGS, with HACCP as a minimum.' },
  { title: 'Export approval', desc: 'For the UK, the EU or the US, as the programme needs.' },
  { title: 'Full lot traceability', desc: 'Farm or vessel to finished carton.' },
  { title: 'Antibiotic-free production', desc: 'Verified by third-party residue testing.' },
  { title: 'Audited labour standards', desc: 'No forced, bonded or child labour.' },
  { title: 'Consistent specification', desc: 'Count, glaze and pack, batch after batch.' },
];

const STEPS = [
  { step: '1', title: 'Introduce your company', desc: 'Send your profile, product list and certificates.' },
  { step: '2', title: 'Standards review', desc: 'We check certifications, specifications and traceability.' },
  { step: '3', title: 'Samples and testing', desc: 'Our team tests and approves your samples.' },
  { step: '4', title: 'Trial to programme', desc: 'Start with a trial shipment, grow into a supply programme.' },
];

function BuyerMark({ buyer }) {
  return (
    <div className={`h-16 w-40 print:h-12 print:w-[17%] flex-shrink-0 rounded-lg flex items-center justify-center px-4 ${buyer.dark ? 'bg-[#0b2d4f]' : 'bg-white border border-ice-300'}`}>
      {buyer.logo ? (
        <img src={buyer.logo} alt={buyer.name} className="max-h-10 max-w-full w-auto object-contain" />
      ) : (
        <span className="font-fraunces italic text-base text-ink-900 text-center leading-tight">{buyer.name}</span>
      )}
    </div>
  );
}

export default function ForSuppliersPage() {
  return (
    <div className="bg-ice-100 min-h-screen">

      {/* Hero */}
      <div className="bg-frost-900 relative overflow-hidden print:h-[297mm] print:flex print:items-center">
        <img src={BRAND_IMGS.containerShip} alt="" className="absolute inset-0 w-full h-full object-cover opacity-50" />
        <div className="absolute inset-0 bg-gradient-to-r from-frost-900 via-frost-900/85 to-frost-900/30" />
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 md:pt-28 pb-12 md:pb-16 print:px-12">
          <p className="text-xs font-semibold tracking-[0.25em] uppercase text-neon-500 font-inter mb-6">Indo Aquatic Ltd · For Suppliers</p>
          <h1 className="font-fraunces text-4xl sm:text-5xl lg:text-7xl text-white font-normal leading-[1.05] mb-6 max-w-4xl" data-testid="suppliers-h1">
            Your product. <span className="italic text-neon-500">Our markets.</span>
          </h1>
          <p className="text-lg sm:text-xl text-white/85 leading-relaxed max-w-2xl font-inter mb-9">
            Supply the UK, Europe and North America through one partner. You produce to the standard; we bring the buyers, the documentation and the market.
          </p>
          <div className="flex flex-wrap gap-4 print:hidden">
            <Link href="/contact" className="inline-flex items-center gap-2 px-7 py-3.5 bg-neon-700 hover:bg-neon-800 text-white font-medium rounded-md transition-colors font-inter" data-testid="suppliers-cta-primary">
              Contact us <ArrowRight size={14} />
            </Link>
            <a href="#network" className="inline-flex items-center gap-2 px-7 py-3.5 border border-white/50 text-white hover:border-white hover:bg-white/10 font-medium rounded-md transition-colors font-inter">
              Explore the network <ArrowDown size={14} />
            </a>
          </div>

          <dl className="mt-14 md:mt-20 grid grid-cols-2 lg:grid-cols-4 gap-3" data-testid="suppliers-stats">
            {STATS.map(stat => (
              <div key={stat.label} className="bg-white/10 border border-white/15 backdrop-blur-sm rounded-xl px-5 py-4 flex flex-col-reverse">
                <dt className="text-[11px] uppercase tracking-widest text-white/75 font-inter">{stat.label}</dt>
                <dd className="font-fraunces text-3xl sm:text-4xl text-white mb-0.5">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* 01 — the interactive map */}
      <section id="network" className="bg-frost-900 border-t border-white/10 py-16 md:py-20 scroll-mt-16 print:break-before-page print:py-10" data-testid="suppliers-network">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-9 max-w-3xl">
            <SectionLabel number="01" text="Global Network" dark />
            <h2 className="font-fraunces text-3xl sm:text-4xl lg:text-5xl text-white mb-3">A leading seafood supplier to Western markets.</h2>
            <p className="text-frost-500 font-inter text-lg print:hidden">Choose where you produce, then pick a market to see where your product can go.</p>
          </div>
          <SupplyMap />
        </div>
      </section>

      {/* Buyer logos */}
      <section className="bg-white border-b border-ice-300 py-9 print:py-6 overflow-hidden" data-testid="suppliers-buyers" aria-label="Buyers who trust our group's product">
        <p className="text-center text-[11px] uppercase tracking-[0.2em] text-frost-700 font-inter mb-6 px-4">Our group’s product is trusted by</p>
        <div className="logo-marquee-wrap">
          <div className="logo-marquee">
            <div className="logo-marquee-set">
              {BUYERS.map(buyer => <BuyerMark key={buyer.name} buyer={buyer} />)}
            </div>
            <div className="logo-marquee-set logo-marquee-copy" aria-hidden="true">
              {BUYERS.map(buyer => <BuyerMark key={buyer.name} buyer={buyer} />)}
            </div>
          </div>
        </div>
      </section>

      {/* 02 — range */}
      <section className="py-16 md:py-20 print:break-before-page print:py-10" data-testid="suppliers-range">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-9">
            <SectionLabel number="02" text="What We Trade" />
            <h2 className="font-fraunces text-3xl sm:text-4xl lg:text-5xl text-ink-900">Prawns first. Seafood wide.</h2>
          </div>
          <ul className="grid grid-cols-2 lg:grid-cols-4 print:grid-cols-4 gap-3 sm:gap-4">
            {RANGE.map(item => (
              <li key={item.title} className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-frost-900" data-testid={`suppliers-range-${item.title.split(' ')[0].toLowerCase()}`}>
                <img src={item.img} alt="" className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-frost-900 via-frost-900/35 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                  <h3 className="font-fraunces text-lg sm:text-2xl text-white leading-tight mb-1">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-white/80 font-inter leading-snug">{item.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 03 — why */}
      <section className="py-16 md:py-20 print:py-10 bg-white border-y border-ice-300" data-testid="suppliers-why">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-9">
            <SectionLabel number="03" text="Why Indo Aquatic" />
            <h2 className="font-fraunces text-3xl sm:text-4xl lg:text-5xl text-ink-900">Network, strength and traceability.</h2>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 gap-3 sm:gap-4">
            {WHY.map(item => (
              <li key={item.title} className="group flex sm:block items-start gap-4 bg-ice-100 border border-ice-300 rounded-2xl p-5 sm:p-6 transition-all duration-300 hover:bg-frost-900 hover:border-frost-900 hover:-translate-y-1 hover:shadow-lg">
                <div className="w-11 h-11 bg-neon-700 rounded-xl flex items-center justify-center flex-shrink-0 sm:mb-4">
                  <item.icon size={20} className="text-white" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-fraunces text-lg sm:text-xl text-ink-900 group-hover:text-white transition-colors mb-1">{item.title}</h3>
                  <p className="text-sm text-frost-700 group-hover:text-white/80 transition-colors leading-relaxed font-inter">{item.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 04 — standards */}
      <section className="py-16 md:py-20 print:py-7 bg-frost-900 print:break-before-page" data-testid="suppliers-standards">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-10 lg:gap-12 print:gap-6 items-start">
            <div className="lg:col-span-2">
              <SectionLabel number="04" text="Standards" dark />
              <h2 className="font-fraunces text-3xl sm:text-4xl lg:text-5xl text-white mb-4">Certified to what buyers ask for first.</h2>
              <p className="text-frost-500 font-inter mb-7">Held across our supply chain, each one audited by an independent third party.</p>
              <ul className="flex flex-wrap gap-2">
                {CERTIFICATIONS.map(cert => {
                  const held = cert.status === 'held';
                  const Icon = held ? BadgeCheck : Clock;
                  return (
                    <li key={cert.id} className="inline-flex items-center gap-2 bg-white/5 border border-white/15 rounded-full pl-2.5 pr-4 py-2 text-sm text-white font-inter" data-testid={`suppliers-cert-${cert.id}`}>
                      <Icon size={16} className="text-neon-500 flex-shrink-0" aria-hidden="true" />
                      {cert.name}{!held && <span className="text-frost-500"> · in progress</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="lg:col-span-3">
              <FitCheck items={LOOK_FOR} />
            </div>
          </div>
        </div>
      </section>

      {/* 05 — steps */}
      <section id="how-it-works" className="py-16 md:py-20 print:py-7 scroll-mt-16" data-testid="suppliers-steps">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-9 print:mb-5">
            <SectionLabel number="05" text="How It Works" />
            <h2 className="font-fraunces text-3xl sm:text-4xl lg:text-5xl text-ink-900">Four steps to a supply programme.</h2>
          </div>
          <SupplierSteps steps={STEPS} />
        </div>
      </section>

      {/* Contact */}
      <section className="bg-neon-700 py-14 md:py-16 print:break-before-page print:h-[297mm] print:flex print:items-center" data-testid="suppliers-contact">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 print:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            <div>
              <h2 className="font-fraunces text-3xl sm:text-4xl lg:text-5xl text-white mb-3">Start a conversation.</h2>
              <p className="text-white/90 font-inter text-lg max-w-lg mb-7">Send us your company profile, product list and certificates.</p>
              <Link href="/contact" className="inline-flex items-center gap-2 px-7 py-3.5 bg-white hover:bg-ice-100 text-ink-900 font-medium rounded-md transition-colors font-inter print:hidden" data-testid="suppliers-cta-contact">
                Contact us <ArrowRight size={14} />
              </Link>
            </div>
            <div className="bg-frost-900 rounded-2xl p-6 sm:p-7">
              <p className="font-fraunces text-2xl text-white mb-4">Indo Aquatic Ltd</p>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <Mail size={17} className="text-neon-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <a href="mailto:sales@iaquatic.com" className="text-white font-inter hover:text-neon-500 transition-colors">sales@iaquatic.com</a>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin size={17} className="text-neon-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-white font-inter text-sm leading-relaxed">Hall Farm, Burrill Lane, Brantingham, Brough, HU15 1YG, United Kingdom</p>
                </li>
              </ul>
              <p className="mt-5 pt-4 border-t border-white/10 text-frost-500 font-inter text-xs leading-relaxed">Registered in England &amp; Wales · Company No. 17230607 · iaquatic.com</p>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
