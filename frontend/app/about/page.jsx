import Link from 'next/link';
import { ArrowRight, Target, MapPin, Users, Snowflake, Layers, Ship, ClipboardCheck, CheckCircle } from 'lucide-react';
import { buildMetadata } from '@/lib/metadata';
import { FadeUp, FadeUpGrid, FadeUpItem } from '@/components/FadeUp';
import SectionLabel from '@/components/SectionLabel';
import StatsBand from '@/components/StatsBand';
import BuyersSection from '@/components/BuyersSection';
import HowWeWork from '@/components/HowWeWork';
import CertCard from '@/components/CertCard';
import { BRAND_IMGS } from '@/data/images';
import { CERTIFICATIONS } from '@/data/certifications';
import {
  COMPANY_STATS, PROFILE_IMGS, GENERATIONS, FAMILY_QUOTE, PLANT_LOCATION,
  FACILITY_INTRO, FACILITY_HERO, FACILITY_GALLERY, APPROVED_ACTIVITIES,
  PACKAGING_STEPS, COLD_STORE, SHIPMENT_DOCS, WHY_PARTNER,
} from '@/data/company';

export const metadata = buildMetadata({
  title: 'About Us',
  description: 'Indo Aquatic Ltd — independent UK supplier and producer of frozen prawns and wider frozen seafood, built on three generations of family aquaculture in Nellore. Two certified processing units, full traceability, UK & EU supply.',
  path: '/about',
});

const PARTNER_ICONS = { integrated: Layers, fcl: Ship, 'uk-team': Users, 'audit-ready': ClipboardCheck };

const PILLARS = [
  { icon: Target, title: 'Prawn-first specialism', desc: 'Prawns are our core category. Every decision — buying, spec, logistics, QC — is made by people whose careers are built on prawns, and the same discipline extends to the wider frozen seafood we supply alongside it.' },
  { icon: Snowflake, title: 'Full UK cold-chain', desc: 'Cold storage at Grimsby and Hull. Frozen delivery across the UK & EU. Sterling or euro pricing with local contracts.' },
  { icon: MapPin, title: 'Traceable origin', desc: 'Full traceability on every shipment. Full chain of custody from our own farms and processing plants — and from trusted partners worldwide — to your UK warehouse.' },
  ...WHY_PARTNER.map(p => ({ icon: PARTNER_ICONS[p.id], title: p.title, desc: p.desc })),
];

const OPERATIONS_STRIP = [
  { img: PROFILE_IMGS.pondPerimeter, label: 'Nellore, India', sub: 'Our BAP-certified farms', alt: 'Fenced prawn pond with a paddle-wheel aerator running, Nellore district' },
  { img: PROFILE_IMGS.peelingDeveining, label: 'HACCP facility', sub: 'Processing & packaging', alt: 'Staff in full PPE peeling and deveining prawns by hand' },
  { img: PROFILE_IMGS.coldStoreDispatch, label: 'Cold store at −18 °C', sub: 'Palletised for direct container loads', alt: 'A wrapped pallet of export cartons being moved in the cold store' },
];

// In-page jump links (the page is long, especially on a phone).
const JUMP_LINKS = [
  { href: '#who-we-are', label: 'Who we are' },
  { href: '#our-story', label: 'Our story' },
  { href: '#facilities', label: 'Facilities' },
  { href: '#difference', label: 'Why us' },
  { href: '#sourcing', label: 'Sourcing' },
  { href: '#buyers', label: 'Buyers' },
  { href: '#how-we-work', label: 'How we work' },
  { href: '#certifications', label: 'Certifications' },
];

// Photo rows: a swipeable strip on phones, a grid from `sm` up.
const SWIPE_ROW = 'swipe-row flex gap-3 overflow-x-auto snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:overflow-visible';
const SWIPE_ITEM = 'min-w-[82%] snap-start sm:min-w-0';

function PhotoTile({ item, className = '' }) {
  return (
    <figure className={`relative overflow-hidden rounded-xl border border-ice-300 bg-frost-900 ${className}`}>
      <img src={item.img} alt={item.alt} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-frost-900/85 via-frost-900/10 to-transparent" />
      <figcaption className="absolute bottom-0 left-0 right-0 p-4">
        <p className="font-fraunces text-white text-base leading-snug">{item.title}</p>
        <p className="text-white/75 text-xs font-inter mt-0.5">{item.sub}</p>
      </figcaption>
    </figure>
  );
}

export default function AboutPage() {
  return (
    <div className="bg-ice-100 min-h-screen">

      <div className="bg-frost-900 relative py-20 md:py-28 overflow-hidden border-b border-white/10">
        <img src={BRAND_IMGS.processingWorkers} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-10" />
        <div className="absolute inset-0 bg-frost-900/80" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.25em] uppercase text-neon-500 font-inter mb-6">Indo Aquatic Ltd</p>
          <h1 className="font-fraunces text-5xl sm:text-6xl lg:text-7xl text-white font-normal leading-[1.05] mb-6 max-w-4xl" data-testid="about-h1">
            A leading seafood supplier to the UK &amp; EU.
          </h1>
          <p className="text-lg text-frost-500 leading-relaxed max-w-2xl font-inter">
            Prawns are our specialism — every format, every processing style — supplied alongside a wider range of premium frozen seafood, with the specification consistency that comes from deep category focus.
          </p>
        </div>
      </div>

      <StatsBand stats={COMPANY_STATS} testId="about-stats" />

      <nav aria-label="On this page" className="bg-white border-b border-ice-300" data-testid="about-jump-links">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ul className="swipe-row flex gap-2 overflow-x-auto py-3 -mx-4 px-4 sm:mx-0 sm:px-0">
            {JUMP_LINKS.map(link => (
              <li key={link.href} className="flex-shrink-0">
                <a href={link.href} className="inline-block text-xs font-medium font-inter text-frost-700 hover:text-neon-700 border border-ice-300 hover:border-neon-700 rounded-full px-3.5 py-2 transition-colors">{link.label}</a>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <section id="who-we-are" className="py-16 md:py-24 scroll-mt-20" data-testid="about-story">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <FadeUp>
              <SectionLabel number="01" text="Who We Are" />
              <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900 mb-6">A UK company built on three generations of aquaculture.</h2>
              <p className="text-frost-700 leading-relaxed mb-5 font-inter">Indo Aquatic Ltd is an independent, UK-registered supplier and producer of frozen prawns and wider frozen seafood. We supply retailers, foodservice operators, retail processors, and wholesale distributors across the UK & EU. <span className="text-frost-700">(Indo Aquatic Ltd. · Established 2026 · Company No. 17230607)</span></p>
              <p className="text-frost-700 leading-relaxed mb-5 font-inter">Behind us is our family's seafood group in Nellore, Andhra Pradesh, whose operations span farming and aquaculture and certified processing and export, based in North Rajupalem — one of India's premier aquaculture districts. Indo Aquatic bridges that prawn harvest directly to UK and European buyers.</p>
              <p className="text-frost-700 leading-relaxed mb-5 font-inter"><span className="font-semibold text-ink-900">We are not a trading house.</span> Our family's group owns and operates two processing units with an integrated supply chain — from farm sourcing through peeling, grading, IQF freezing and export — and its farming arm anchors supply from source. That means quality control at every stage, honest pricing, and a supply partner you can audit directly.</p>
              <p className="text-frost-700 leading-relaxed font-inter">Alongside our own farms and plants, we work with a carefully selected network of trusted partners across the world's leading prawn-producing regions — every lot inspected and documented at every step, from pond to UK plate.</p>
            </FadeUp>
            <FadeUp delay={0.12}>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl overflow-hidden aspect-[4/3] border border-ice-300 shadow-sm">
                  <img src={PROFILE_IMGS.plantExteriorDusk} alt="Processing and export unit at dusk with a refrigerated container on the forecourt" loading="lazy" className="w-full h-full object-cover" />
                </div>
                <div className="rounded-2xl overflow-hidden aspect-[4/3] border border-ice-300 shadow-sm">
                  <img src={PROFILE_IMGS.plantExteriorSunset} alt="Processing unit at sunset with refrigerated containers being loaded" loading="lazy" className="w-full h-full object-cover" />
                </div>
                <p className="col-span-2 text-xs text-frost-700 font-inter">Our family group's two processing units — {PLANT_LOCATION}.</p>
              </div>
            </FadeUp>
          </div>
        </div>
      </section>

      <section className="border-t border-ice-300" data-testid="about-operations">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-ice-300">
          {OPERATIONS_STRIP.map(item => (
            <div key={item.label} className="relative overflow-hidden aspect-[4/3] sm:aspect-auto sm:h-56">
              <img src={item.img} alt={item.alt} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-frost-900/80 via-frost-900/30 to-transparent" />
              <div className="absolute bottom-4 left-4">
                <p className="font-fraunces text-white text-sm mb-0.5">{item.label}</p>
                <p className="text-white/60 text-xs font-inter uppercase tracking-wider">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="our-story" className="py-16 md:py-24 bg-frost-900 scroll-mt-16" data-testid="about-generations">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeUp className="mb-12 text-center">
            <SectionLabel number="02" text="Our Story · Nellore, Andhra Pradesh" dark />
            <h2 className="font-fraunces text-4xl sm:text-5xl text-white mb-4">Three generations. <span className="italic text-neon-500">One coastline.</span></h2>
            <p className="text-frost-500 font-inter italic max-w-2xl mx-auto">A family built on the waters of Nellore — now bringing that same tradition to the UK.</p>
          </FadeUp>
          <ol className="relative border-l border-white/15 ml-3 sm:ml-6 space-y-10">
            {GENERATIONS.map((g, i) => (
              <li key={g.title} className="pl-8 sm:pl-10 relative" data-testid={`generation-${i + 1}`}>
                <span className="absolute -left-[7px] top-1.5 w-3.5 h-3.5 rounded-full bg-neon-500 ring-4 ring-frost-900" aria-hidden="true" />
                <FadeUp>
                  <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-neon-500 font-inter mb-2">{g.label}</p>
                  <h3 className="font-fraunces text-2xl text-white mb-3">{g.title}</h3>
                  <p className="text-frost-500 leading-relaxed font-inter max-w-3xl">{g.body}</p>
                </FadeUp>
              </li>
            ))}
          </ol>
          <FadeUp className="mt-14">
            <figure className="bg-white/5 border border-white/10 rounded-2xl px-6 py-10 sm:px-12 text-center">
              <blockquote className="font-fraunces italic text-xl sm:text-2xl text-white leading-relaxed max-w-3xl mx-auto">
                “{FAMILY_QUOTE.text}”
              </blockquote>
              <figcaption className="mt-6 text-[11px] uppercase tracking-[0.2em] text-frost-500 font-inter">{FAMILY_QUOTE.attribution}</figcaption>
            </figure>
          </FadeUp>
        </div>
      </section>

      <section id="facilities" className="py-16 md:py-24 scroll-mt-20" data-testid="about-facilities">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeUp className="mb-10">
            <SectionLabel number="03" text="Our Facilities" />
            <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900 mb-3">Two certified processing units. One integrated supply chain.</h2>
            <p className="text-frost-700 font-inter max-w-2xl">{FACILITY_INTRO}</p>
            <p className="text-xs text-frost-700 font-inter mt-3 sm:hidden" aria-hidden="true">Swipe the photo rows to see more.</p>
          </FadeUp>
          <FadeUp>
            <figure className="relative overflow-hidden rounded-2xl border border-ice-300 bg-frost-900 aspect-[16/9] md:aspect-[21/8]">
              <img src={FACILITY_HERO.img} alt={FACILITY_HERO.alt} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-frost-900/70 via-transparent to-transparent" />
              <figcaption className="absolute bottom-4 left-5 text-white/90 text-sm font-inter">{FACILITY_HERO.caption}</figcaption>
            </figure>
          </FadeUp>
          <FadeUpGrid className={`${SWIPE_ROW} sm:grid-cols-2 lg:grid-cols-3 mt-3`} aria-label="Processing unit photos">
            {FACILITY_GALLERY.map(item => (
              <FadeUpItem key={item.title} className={SWIPE_ITEM}>
                <PhotoTile item={item} className="aspect-[16/10]" />
              </FadeUpItem>
            ))}
          </FadeUpGrid>
          <FadeUp className="mt-6 bg-white border border-ice-300 rounded-xl p-6 shadow-sm">
            <p className="text-xs font-semibold tracking-[0.2em] uppercase text-neon-700 font-inter mb-3">Approved activities · Farmed prawns</p>
            <ul className="flex flex-wrap gap-2 mb-3">
              {APPROVED_ACTIVITIES.map(a => (
                <li key={a} className="text-sm text-ink-900 font-inter border border-ice-300 bg-ice-100 rounded-md px-3 py-1.5">{a}</li>
              ))}
            </ul>
            <p className="text-sm text-frost-700 font-inter">On-site cooking and blanching facilities, with Government of India (Export Inspection Council) export approval for both units.</p>
          </FadeUp>

          <FadeUp className="mt-14 mb-6">
            <h3 className="font-fraunces text-2xl text-ink-900">Packaging &amp; cold chain</h3>
          </FadeUp>
          <FadeUpGrid className={`${SWIPE_ROW} sm:grid-cols-2 lg:grid-cols-4`} aria-label="Packaging and cold chain photos">
            {PACKAGING_STEPS.map(item => (
              <FadeUpItem key={item.title} className={SWIPE_ITEM}>
                <PhotoTile item={item} className="aspect-[4/3]" />
              </FadeUpItem>
            ))}
          </FadeUpGrid>
          <FadeUp className="mt-3">
            <PhotoTile item={COLD_STORE} className="aspect-[16/9] md:aspect-[21/6]" />
          </FadeUp>
          <FadeUp className="mt-6">
            <p className="text-sm font-semibold text-ink-900 font-inter mb-3">All shipments include:</p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SHIPMENT_DOCS.map(doc => (
                <li key={doc} className="flex items-center gap-3 bg-white border border-ice-300 rounded-lg px-4 py-3 shadow-sm">
                  <CheckCircle size={14} className="text-neon-700 flex-shrink-0" />
                  <span className="text-sm text-frost-700 font-inter">{doc}</span>
                </li>
              ))}
            </ul>
          </FadeUp>
        </div>
      </section>

      <section id="difference" className="py-16 md:py-24 border-t border-ice-300 scroll-mt-20" data-testid="about-pillars">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeUp className="mb-12">
            <SectionLabel number="04" text="The Indo Aquatic Difference" />
            <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900 max-w-2xl">Why specialist depth produces better outcomes for buyers.</h2>
          </FadeUp>
          <FadeUpGrid className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            {PILLARS.map(pillar => (
              <FadeUpItem key={pillar.title}>
                <div className="flex items-start gap-4" data-testid={`pillar-${pillar.title.split(' ')[0].toLowerCase()}`}>
                  <div className="w-10 h-10 bg-white border border-ice-300 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                    <pillar.icon size={18} className="text-neon-700" />
                  </div>
                  <div>
                    <h3 className="font-fraunces text-lg text-ink-900 mb-2">{pillar.title}</h3>
                    <p className="text-sm text-frost-700 leading-relaxed font-inter">{pillar.desc}</p>
                  </div>
                </div>
              </FadeUpItem>
            ))}
          </FadeUpGrid>
        </div>
      </section>

      <section id="sourcing" className="py-16 md:py-24 border-t border-ice-300 scroll-mt-20" data-testid="about-sourcing">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <FadeUp delay={0.12} className="order-2 lg:order-1">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl overflow-hidden aspect-[4/3] border border-ice-300 shadow-sm col-span-2">
                  <img src={PROFILE_IMGS.pdPostPeel} alt="Freshly peeled and deveined vannamei prawns graded in a basket" loading="lazy" className="w-full h-full object-cover" />
                </div>
                <div className="rounded-xl overflow-hidden aspect-[4/3] border border-ice-300 shadow-sm">
                  <img src={PROFILE_IMGS.pdGraded} alt="Peeled and deveined vannamei prawns of consistent size" loading="lazy" className="w-full h-full object-cover" />
                </div>
                <div className="rounded-xl overflow-hidden aspect-[4/3] border border-ice-300 shadow-sm">
                  <img src={BRAND_IMGS.containerShip} alt="Container ship carrying frozen cargo" loading="lazy" className="w-full h-full object-cover" />
                </div>
              </div>
              <p className="text-xs text-frost-700 font-inter mt-3">Fresh-peeled vannamei, straight from the floor — natural colour, uniform curl, graded and ready for IQF freezing within minutes of peeling.</p>
            </FadeUp>
            <FadeUp className="order-1 lg:order-2">
              <SectionLabel number="05" text="Sourcing" />
              <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900 mb-6">Our own farms. Our own plants. Our own standards.</h2>
              <p className="text-frost-700 leading-relaxed mb-5 font-inter">Our directors' family owns and operates prawn farms and processing facilities in {PLANT_LOCATION} — one of India's most productive prawn-farming regions — alongside a trusted network of partners across other leading prawn-producing regions worldwide.</p>
              <p className="text-frost-700 leading-relaxed mb-5 font-inter">We don't rely on spot market purchasing. Every stage — farming, processing, quality control — is closely managed to our own standard, whether at our own facilities or through our vetted partners, so spec, quality, and full traceability are controlled at every step.</p>
              <p className="text-frost-700 leading-relaxed mb-8 font-inter">UK buyers get the benefit of this reach and control — direct full-container shipments from Nellore to UK ports, sterling pricing, UK contracts, and an account team in the same time zone.</p>
              <Link href="/contact" className="inline-flex items-center gap-2 text-sm text-neon-700 hover:text-neon-800 font-medium font-inter transition-colors" data-testid="about-contact-link">
                Get in touch <ArrowRight size={14} />
              </Link>
            </FadeUp>
          </div>
        </div>
      </section>

      <BuyersSection number="06" />

      <HowWeWork number="07" />

      <section id="certifications" className="py-16 border-t border-ice-300 scroll-mt-20" data-testid="about-certs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeUp className="mb-10">
            <SectionLabel number="08" text="Certifications" />
            <h2 className="font-fraunces text-3xl text-ink-900 mb-3">The standards we hold.</h2>
            <p className="text-frost-700 font-inter max-w-2xl">Every certification is audited by an independent third-party body — no self-declarations. Our supply chain is built to meet the documentation and certification requirements of UK retail and foodservice buyers. <Link href="/sustainability" className="text-neon-700 underline hover:text-neon-800">See issue, grade and validity for each</Link>.</p>
          </FadeUp>
          <FadeUpGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CERTIFICATIONS.map(cert => (
              <FadeUpItem key={cert.id}>
                <CertCard cert={cert} testId={`cert-${cert.name.toLowerCase().replace(/ /g, '-')}`} className="bg-white shadow-sm" />
              </FadeUpItem>
            ))}
          </FadeUpGrid>
        </div>
      </section>

      <section className="py-16 bg-neon-700">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-fraunces text-3xl text-white mb-3">Get in touch with us.</h2>
          <p className="text-white/90 mb-8 font-inter">Get in touch with our UK account team to discuss volumes, specifications, and supply arrangements.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/contact" className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-frost-900 hover:bg-ink-900 text-white font-medium rounded-md transition-colors font-inter" data-testid="about-contact-cta">
              Contact us <ArrowRight size={14} />
            </Link>
            <Link href="/products" className="inline-flex items-center justify-center gap-2 px-7 py-3.5 border border-white/40 text-white hover:bg-white/10 font-medium rounded-md transition-colors font-inter">
              View our range
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
