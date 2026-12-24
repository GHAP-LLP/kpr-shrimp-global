import Link from 'next/link';
import {
  ArrowRight, Snowflake, Flame, UtensilsCrossed,
  Target, MapPin, Users, CheckCircle, X,
  Leaf, Ship, Warehouse, Shield, Layers, ClipboardCheck,
} from 'lucide-react';
import { buildMetadata } from '@/lib/metadata';
import { FadeUp, FadeUpGrid, FadeUpItem } from '@/components/FadeUp';
import HeroSection from '@/components/HeroSection';
import SectionLabel from '@/components/SectionLabel';
import { IMG } from '@/data/products';
import { BRAND_IMGS } from '@/data/images';
import { CERTIFICATIONS } from '@/data/certifications';
import StatsBand from '@/components/StatsBand';
import CertCard from '@/components/CertCard';
import { COMPANY_STATS, COMPANY_STATEMENT, COMPANY_PROMISE, PROFILE_IMGS, BUYERS } from '@/data/company';

export const metadata = {
  ...buildMetadata({
    description: 'Frozen king prawns, shellfish, whole fish, and fillets for UK & EU trade buyers. IQF raw, cooked, and value-added ranges from our own farms, with certified processing and full traceability.',
    path: '/',
  }),
};

/* Buyer logos directly under the hero — the full list is on /about#buyers */
function BuyerStrip() {
  return (
    <section className="bg-white border-b border-ice-300" aria-label="Buyers we work with" data-testid="home-buyer-strip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-frost-700 font-inter">Trusted by leading buyers</p>
          <Link href="/about#buyers" className="inline-flex items-center gap-1.5 text-xs text-neon-700 hover:text-neon-800 font-semibold font-inter whitespace-nowrap">
            All buyers <ArrowRight size={12} />
          </Link>
        </div>
        <ul className="swipe-row flex items-center gap-6 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-10 lg:gap-5 lg:overflow-visible">
          {BUYERS.map(buyer => (
            <li key={buyer.name} className="flex-shrink-0 w-24 lg:w-auto h-11 flex items-center justify-center">
              {buyer.logo ? (
                <img src={buyer.logo} alt={buyer.name} loading="lazy" className="max-h-full max-w-full w-auto object-contain" />
              ) : (
                <span className="font-fraunces italic text-sm text-ink-900 text-center leading-tight">{buyer.name}</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* Company statement + headline figures (from the company profile) */
const PROMISE_POINTS = [
  'HACCP & BRCGS-certified processing',
  'Verified CSR & workforce welfare programme',
  'Farm-to-UK-port traceability on every consignment',
  'Direct FCL shipments — no intermediary margin',
];

function PromiseSection() {
  return (
    <section className="bg-frost-900 border-t border-white/10" data-testid="promise-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.25em] uppercase text-neon-500 font-inter mb-4">UK-registered · Est. 2026</p>
            <p className="font-fraunces italic text-2xl sm:text-3xl text-white leading-snug mb-4">“{COMPANY_PROMISE}”</p>
            <p className="text-frost-500 font-inter leading-relaxed">{COMPANY_STATEMENT}</p>
          </div>
          <ul className="space-y-3">
            {PROMISE_POINTS.map(point => (
              <li key={point} className="flex items-start gap-3">
                <ClipboardCheck size={16} className="text-neon-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <span className="text-sm text-white/90 font-inter">{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* 02 · Sustainability & Certifications */
function SustainabilitySection() {
  return (
    <section className="py-16 md:py-24 bg-white border-y border-ice-300" data-testid="sustainability-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeUp className="mb-10">
          <SectionLabel number="02" text="Sustainability & Certifications" />
          <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900 mb-3">Responsibly farmed. Independently certified.</h2>
          <p className="text-frost-700 font-inter max-w-2xl">Antibiotic-free production, audited labour standards, and an unbroken cold chain — verified by the certifications UK and EU buyers ask for first. Every one is audited by an independent third-party body.</p>
        </FadeUp>
        <FadeUpGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CERTIFICATIONS.map(cert => (
            <FadeUpItem key={cert.id}>
              <CertCard cert={cert} testId={`home-cert-${cert.id}`} className="bg-ice-100" />
            </FadeUpItem>
          ))}
        </FadeUpGrid>
        <FadeUp className="mt-8">
          <Link href="/sustainability" className="inline-flex items-center gap-2 text-sm text-neon-700 hover:text-neon-800 font-medium font-inter transition-colors" data-testid="home-sustainability-link">
            Our full sustainability &amp; traceability statement <ArrowRight size={14} />
          </Link>
        </FadeUp>
      </div>
    </section>
  );
}

/* 01 · Who We Are */
function WhoWeAreSection() {
  return (
    <section className="py-16 md:py-24 bg-ice-100" data-testid="who-we-are-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <FadeUp>
            <SectionLabel number="01" text="Who We Are" />
            <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900 mb-6">Three generations of family aquaculture, supplying the UK &amp; EU.</h2>
            <p className="text-frost-700 leading-relaxed mb-5 font-inter">Indo Aquatic Ltd is an independent, UK-registered seafood supplier and producer. Behind us is our family's seafood group in Nellore, Andhra Pradesh: our grandparents farmed the tidal ponds, our parents built the peeling sheds, and today the group runs BAP-certified farms and two certified processing units.</p>
            <p className="text-frost-700 leading-relaxed mb-5 font-inter">We are not a trading house. Farming, peeling, grading, IQF freezing and export are integrated, which means quality control at every stage, honest pricing, and a supply partner you can audit directly.</p>
            <Link href="/about" className="inline-flex items-center gap-2 text-sm text-neon-700 hover:text-neon-800 font-medium font-inter transition-colors" data-testid="home-about-link">
              More about us <ArrowRight size={14} />
            </Link>
          </FadeUp>
          <FadeUp delay={0.12}>
            <div className="rounded-2xl overflow-hidden aspect-[4/3] border border-ice-300 shadow-sm">
              <img src={PROFILE_IMGS.processingGrading} alt="Staff in full PPE grading prawns at our family group's processing unit in Nellore" loading="lazy" className="w-full h-full object-cover" />
            </div>
          </FadeUp>
        </div>
      </div>
    </section>
  );
}

/* 03 · Products We Serve */
const PRODUCT_CARDS = [
  { icon: Snowflake, name: 'Frozen Raw Prawns', href: '/products/frozen-raw-prawns', image: IMG.frozenRaw, desc: 'HOSO, HLSO, PD, PUD, EZ-peel — every major processing style, IQF or block frozen.', badge: 'Core range' },
  { icon: Flame, name: 'Cooked Prawns', href: '/products/cooked-prawns', image: IMG.cooked, desc: 'Fully cooked peeled and tail-on. Salad-ready, retail-ready. BRC-certified, no cook loss.' },
  { icon: UtensilsCrossed, name: 'Added Value Innovation', href: '/products/ready-to-cook', image: IMG.readyToCook, desc: 'Breaded, tempura, popcorn, noodle-wrapped, coconut and more. Par-fried, cooks direct from frozen.' },
];

function ProductsSection() {
  return (
    <section className="py-16 md:py-24 bg-ice-100" data-testid="product-range-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeUp className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <SectionLabel number="03" text="Products We Serve" />
            <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900">Prawns first. Seafood wide.</h2>
          </div>
          <Link href="/products" className="flex items-center gap-2 text-sm text-frost-700 hover:text-neon-700 font-medium transition-colors whitespace-nowrap font-inter">
            Full range <ArrowRight size={14} />
          </Link>
        </FadeUp>
        <FadeUpGrid className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {PRODUCT_CARDS.map(card => (
            <FadeUpItem key={card.name}>
              <Link href={card.href} className="group block rounded-xl overflow-hidden border border-ice-300 bg-white hover:border-frost-500 hover:shadow-lg transition-all duration-300 h-full shadow-sm" data-testid={`product-card-${card.name.toLowerCase().replace(/ /g, '-')}`}>
                <div className="relative aspect-[16/9] overflow-hidden bg-frost-900">
                  <img src={card.image} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:opacity-95 group-hover:scale-105 transition-all duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-frost-900/70 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 flex items-center gap-2">
                    <div className="w-7 h-7 bg-neon-700 rounded flex items-center justify-center">
                      <card.icon size={13} className="text-white" />
                    </div>
                  </div>
                  {card.badge && (
                    <span className="absolute top-3 right-3 bg-neon-700 text-white text-[10px] font-semibold px-2 py-0.5 rounded font-inter uppercase tracking-wide">{card.badge}</span>
                  )}
                </div>
                <div className="p-5">
                  <h3 className="font-fraunces text-xl text-ink-900 mb-2">{card.name}</h3>
                  <p className="text-sm text-frost-700 leading-relaxed font-inter">{card.desc}</p>
                  <div className="mt-4 flex items-center gap-1 text-neon-700 text-sm font-medium font-inter group-hover:gap-2 transition-all">View range <ArrowRight size={14} /></div>
                </div>
              </Link>
            </FadeUpItem>
          ))}
        </FadeUpGrid>
        <FadeUp className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3 bg-white border border-ice-300 rounded-xl px-5 py-4">
          <p className="text-sm text-frost-700 font-inter flex-1">Beyond prawns: frozen shellfish, whole fish, and fillets — delivered through our global distribution network.</p>
          <Link href="/products/wider-seafood-range" className="inline-flex items-center gap-2 text-sm text-neon-700 hover:text-neon-800 font-semibold font-inter whitespace-nowrap">
            Wider seafood range <ArrowRight size={14} />
          </Link>
        </FadeUp>
      </div>
    </section>
  );
}

/* Contact fold */
function ContactSection() {
  return (
    <section className="py-16 md:py-20 bg-neon-700" data-testid="home-contact-section">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="text-white/80 text-xs font-semibold uppercase tracking-widest font-inter mb-3">Get In Touch</p>
            <h2 className="font-fraunces text-3xl sm:text-4xl text-white mb-3">Get in touch with us.</h2>
            <p className="text-white/90 font-inter leading-relaxed">Tell us your sector, the products you buy, and your volumes — our team will come back with specification, pricing, and lead times.</p>
          </div>
          <div className="flex flex-col gap-3 flex-shrink-0">
            <Link href="/contact" className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-frost-900 hover:bg-ink-900 text-white font-semibold rounded-md transition-colors font-inter" data-testid="home-contact-fold-cta">
              Contact us <ArrowRight size={15} />
            </Link>
            <a href="https://wa.me/971561818930" target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center px-8 py-3.5 border border-white/40 text-white hover:bg-white/10 font-semibold rounded-md transition-colors font-inter">
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* 04 · Why Indo Aquatic */
const WHY_POINTS = [
  { icon: Target, title: 'Spec consistency, batch to batch', desc: 'Tight count tolerances, glaze, and uniformity across every order, every product line.' },
  { icon: Snowflake, title: 'UK & EU cold-chain delivery', desc: 'Cold storage at Grimsby and Hull, unbroken cold chain from origin to your depot.' },
  { icon: MapPin, title: 'Traceability to source', desc: 'Full traceability on every shipment. Full chain of custody.' },
  { icon: Users, title: 'Dedicated account team', desc: 'Sterling pricing, local contracts, one account manager who knows your spec.' },
  { icon: Layers, title: 'Vertically integrated', desc: 'Our group owns its processing units and sources directly from farms — no middlemen, honest pricing.' },
  { icon: Ship, title: 'Direct FCL shipments', desc: 'Full container loads, Nellore to UK ports. Advance scheduling, consistent lead times, no consolidation delays.' },
];

const COMPARISON = {
  generic: ['Seafood as one of 50+ commodity lines', 'Inconsistent spec across orders', 'Multiple unknown intermediaries', 'No direct farm access'],
  ours: ['Seafood-first specialist', 'Spec locked batch to batch', 'Own farms + global distribution network', 'Full lot traceability'],
};

function WhySection() {
  return (
    <section className="py-16 md:py-24 bg-ice-100" data-testid="why-specialist-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeUp className="mb-10">
          <SectionLabel number="04" text="Why Indo Aquatic" />
          <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900">Specialist depth. Full-range supply.</h2>
        </FadeUp>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-3">
            <FadeUpGrid className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {WHY_POINTS.map(point => (
                <FadeUpItem key={point.title}>
                  <div className="flex items-start gap-4 bg-white border border-ice-300 rounded-xl p-5 h-full">
                    <div className="w-9 h-9 bg-white border border-ice-300 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                      <point.icon size={16} className="text-neon-700" />
                    </div>
                    <div>
                      <h3 className="font-fraunces text-lg text-ink-900 mb-1">{point.title}</h3>
                      <p className="text-sm text-frost-700 leading-relaxed font-inter">{point.desc}</p>
                    </div>
                  </div>
                </FadeUpItem>
              ))}
            </FadeUpGrid>
          </div>
          <FadeUp className="lg:col-span-2">
            <div className="bg-white border border-ice-300 rounded-xl overflow-hidden shadow-sm h-full">
              <div className="grid grid-cols-2 divide-x divide-ice-300 h-full">
                <div className="p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-frost-500 font-inter mb-5">Commodity trader</p>
                  <ul className="space-y-4">
                    {COMPARISON.generic.map(g => (
                      <li key={g} className="flex items-start gap-2">
                        <X size={13} className="text-frost-700/60 flex-shrink-0 mt-0.5" />
                        <span className="text-xs text-frost-700 font-inter leading-snug">{g}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="p-5 bg-ice-100/60">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-neon-700 font-inter mb-5">Indo Aquatic</p>
                  <ul className="space-y-4">
                    {COMPARISON.ours.map(k => (
                      <li key={k} className="flex items-start gap-2">
                        <CheckCircle size={13} className="text-neon-700 flex-shrink-0 mt-0.5" />
                        <span className="text-xs text-ink-900 font-semibold font-inter leading-snug">{k}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </FadeUp>
        </div>
      </div>
    </section>
  );
}

/* 05 · Supply Chain */
const PROCESS_STEPS = [
  { step: '01', Icon: Leaf, title: 'Farmed & Processed', sub: 'Our own farms & partner network', desc: 'Litopenaeus vannamei farmed and processed at our own facilities, and by trusted partners around the world. HACCP-controlled processing, full lot documentation generated at source.', image: BRAND_IMGS.farmAerial, imageAlt: 'Fenced prawn pond with a paddle-wheel aerator, Nellore district' },
  { step: '02', Icon: Shield, title: 'Sampled & Tested', sub: 'Verified in-house', desc: 'Samples drawn from every farm and partner are tested and finalised at our own Indo Aquatic facility. Residue testing, count tolerances checked, Certificate of Analysis issued before dispatch.', image: BRAND_IMGS.qualityControl, imageAlt: 'Prawns being graded and sorted on the processing line' },
  { step: '03', Icon: Ship, title: 'Cold-Chain Shipping', sub: 'Global origins → UK & EU', desc: 'Temperature-controlled from origin to port. Continuous cold chain. Time-temperature records travel with every consignment.', image: BRAND_IMGS.containerShip, imageAlt: 'Container ship carrying frozen cargo' },
  { step: '04', Icon: Warehouse, title: 'UK Cold Storage', sub: 'Grimsby / Hull', desc: 'UK-held cold-chain stock. Sterling pricing, UK contracts, UK-based account team. Ready for despatch across the UK & EU within agreed lead times.', image: BRAND_IMGS.coldWarehouse, imageAlt: 'UK cold storage' },
];

function ProcessSection() {
  return (
    <section className="py-16 md:py-24 bg-frost-900" data-testid="process-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeUp className="mb-14">
          <SectionLabel number="05" text="Supply Chain" dark />
          <h2 className="font-fraunces text-3xl sm:text-4xl text-white mb-3">Farm to warehouse. Transparent at every step.</h2>
          <p className="text-frost-500 font-inter max-w-2xl">Full chain of custody across our own farms, processing plants, and global distribution network — you know exactly where your product comes from and how it got here.</p>
        </FadeUp>
        <FadeUpGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-white/5 rounded-xl overflow-hidden border border-white/5">
          {PROCESS_STEPS.map((s, i) => (
            <FadeUpItem key={s.step}>
              <div className="bg-frost-900 h-full flex flex-col relative" data-testid={`process-step-${s.step}`}>
                <div className="relative h-40 flex-shrink-0 overflow-hidden">
                  <img src={s.image} alt={s.imageAlt} loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-55" />
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-frost-900/30 to-frost-900" />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <div className="w-8 h-8 bg-neon-500/20 border border-neon-500/40 rounded-lg flex items-center justify-center backdrop-blur-sm">
                      <s.Icon size={14} className="text-neon-500" />
                    </div>
                    <span className="font-mono text-[10px] text-white/70 font-semibold tracking-[0.2em] bg-frost-900/50 px-1.5 py-0.5 rounded">{s.step}</span>
                  </div>
                </div>
                <div className="px-5 pb-6 pt-3 flex-1">
                  <h3 className="font-fraunces text-base text-white mb-0.5">{s.title}</h3>
                  <p className="text-[10px] text-neon-500 font-inter font-semibold uppercase tracking-widest mb-3">{s.sub}</p>
                  <p className="text-sm text-frost-500 leading-relaxed font-inter">{s.desc}</p>
                </div>
                {i < PROCESS_STEPS.length - 1 && (
                  <div className="hidden lg:flex absolute top-[5rem] right-0 translate-x-1/2 z-10 items-center justify-center w-5 h-5 bg-frost-900 rounded-full border border-white/10">
                    <ArrowRight size={10} className="text-neon-500/50" />
                  </div>
                )}
              </div>
            </FadeUpItem>
          ))}
        </FadeUpGrid>
      </div>
    </section>
  );
}

const homeSchema = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Indo Aquatic Frozen Seafood Range',
  description: 'Frozen prawn range across raw, cooked, and added value formats, plus a wider frozen seafood range',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Frozen Raw Prawns', url: 'https://iaquatic.com/products/frozen-raw-prawns' },
    { '@type': 'ListItem', position: 2, name: 'Cooked Prawns', url: 'https://iaquatic.com/products/cooked-prawns' },
    { '@type': 'ListItem', position: 3, name: 'Added Value Innovation', url: 'https://iaquatic.com/products/ready-to-cook' },
    { '@type': 'ListItem', position: 4, name: 'Wider Seafood Range', url: 'https://iaquatic.com/products/wider-seafood-range' },
  ],
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeSchema) }} />
      <HeroSection />
      <BuyerStrip />
      <PromiseSection />
      <StatsBand stats={COMPANY_STATS} dark testId="home-stats" />
      <WhoWeAreSection />
      <SustainabilitySection />
      <ProductsSection />
      <ContactSection />
      <WhySection />
      <ProcessSection />
    </>
  );
}
