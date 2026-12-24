import Link from 'next/link';
import { ArrowRight, Eye, Thermometer, Leaf, Shield, CheckCircle, Clock, Users, Scale } from 'lucide-react';
import { buildMetadata } from '@/lib/metadata';
import { FadeUp, FadeUpGrid, FadeUpItem } from '@/components/FadeUp';
import SectionLabel from '@/components/SectionLabel';
import { BRAND_IMGS } from '@/data/images';
import { CERTIFICATIONS } from '@/data/certifications';
import {
  PROFILE_IMGS, PLANT_LOCATION, FARM_INTRO, FARM_FEATURES, BAP_FARM_COVERS,
  CSR_INTRO, CSR_RECORD, CSR_REPORT_NOTE,
} from '@/data/company';

export const metadata = buildMetadata({
  title: 'Sustainability',
  description: "Indo Aquatic's record on responsible aquaculture: BAP-certified farms, BRCGS Grade A processing, full traceability, and a documented community and workforce welfare programme.",
  path: '/sustainability',
});

const CERT_ROADMAP = CERTIFICATIONS.map(c => ({
  name: c.name,
  desc: c.desc,
  detail: c.detail,
  status: c.status === 'held' ? 'active' : 'progress',
}));

const COMMITMENTS = [
  { icon: Eye, title: "Full traceability", desc: "Every shipment carries full provenance documentation — source lot, processing date, cold chain record, and country of origin. Chain of custody available on request for any SKU." },
  { icon: Thermometer, title: "Unbroken cold chain", desc: "Temperature-controlled from processing facility to UK cold storage, whether the shipment originates in India or another partner region worldwide. All shipments logged with time-temperature records, with no breaks in the chain." },
  { icon: Leaf, title: "Responsible aquaculture", desc: "Our own farms and partner operations hold BAP and ASC certification, subject to ongoing third-party audit. ASC is now in place across our primary supply operations, covering environmental and social responsibility standards." },
  { icon: Shield, title: "Documentation on demand", desc: "Full spec sheets, nutritional data, allergen declarations, HACCP documentation, and country of origin certificates available for every product in our range." },
];

const PRACTICES = [
  { title: "No antibiotic use", desc: "Committed to antibiotic-free production across farmed stock. Verifiable via third-party residue testing." },
  { title: "Feed provenance", desc: "Feed ingredients tracked to certified mills. No use of prohibited species or unapproved additives." },
  { title: "Water management", desc: "Closed pond systems with controlled water exchange. Effluent treatment before discharge." },
  { title: "Worker welfare", desc: "Operations audited for labour standards. No use of forced or child labour across processing facilities." },
  { title: "Waste minimisation", desc: "Prawn heads, shells, and trimmings directed to by-product processing where feasible. Packaging waste targets in place." },
  { title: "Energy efficiency", desc: "Cold chain infrastructure designed to minimise refrigerant use. LED and energy-efficient processing equipment." },
];

// NEEDS REVIEW: generic, defensible commitment language for Indo Aquatic Ltd (the importer/distributor) — confirm with a director before publishing. Do not add specific standards/memberships not actually held.
const ETHICAL_COMMITMENTS = [
  { icon: Scale, title: "Fair and lawful trading", desc: "Indo Aquatic conducts business in line with UK trading law and expects the same of every supplier we work with — clear contracts, fair payment terms, and no tolerance for bribery or corruption." },
  { icon: Users, title: "No forced or child labour", desc: "We do not tolerate forced, bonded, or child labour anywhere in our supply chain, and we expect suppliers to uphold the same standard across their own operations." },
  { icon: Shield, title: "Right to review our supply chain", desc: "We reserve the right to request evidence of labour and safety standards from any supplier, and to review or end a supplier relationship where standards are not met." },
  { icon: Eye, title: "Open to scrutiny", desc: "We welcome questions from customers on how our supply chain operates and will respond directly rather than pointing to a certificate alone." },
];

export default function SustainabilityPage() {
  const FARM_IMG = BRAND_IMGS.farmFacility;

  return (
    <div className="bg-ice-100 min-h-screen">

      <div className="bg-frost-900 relative py-20 md:py-28 overflow-hidden border-b border-white/10">
        <img src={FARM_IMG} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-10" />
        <div className="absolute inset-0 bg-frost-900/80" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.25em] uppercase text-neon-500 font-inter mb-6">Responsible Sourcing</p>
          <h1 className="font-fraunces text-5xl sm:text-6xl lg:text-7xl text-white font-normal leading-[1.05] mb-6 max-w-4xl" data-testid="sustainability-h1">
            Supply chain integrity, from farm to UK warehouse.
          </h1>
          <p className="text-lg text-frost-500 leading-relaxed max-w-2xl font-inter">
            Sustainability in seafood supply isn't just environmental — it's also about traceability, labour standards, documentation, and the kind of consistency that lets buyers trust what's in their product.
          </p>
        </div>
      </div>

      <section className="py-16 md:py-24" data-testid="cert-roadmap">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeUp className="mb-12">
            <SectionLabel number="01" text="Certifications" />
            <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900 mb-3">The standards we hold.</h2>
            <p className="text-frost-700 font-inter max-w-2xl">Every certification is audited by an independent third-party body — no self-declarations — across farming, processing, food safety, halal and US import registration. Certificate copies are available on request through our <Link href="/contact" className="text-neon-700 underline hover:text-neon-800">contact form</Link>.</p>
          </FadeUp>
          <FadeUpGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CERT_ROADMAP.map(cert => (
              <FadeUpItem key={cert.name}>
                <div className="bg-white border border-ice-300 rounded-xl p-5 h-full shadow-sm" data-testid={`cert-${cert.name.toLowerCase().replace(/ /g, '-')}`}>
                  <div className="flex items-start gap-3 mb-3">
                    {cert.status === 'active' ? (
                      <CheckCircle size={18} className="text-neon-700 flex-shrink-0 mt-0.5" />
                    ) : (
                      <Clock size={18} className="text-frost-500 flex-shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-inter font-semibold text-ink-900 text-sm">{cert.name}</h3>
                        <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded uppercase tracking-wider ${cert.status === 'active' ? 'bg-neon-500/20 text-neon-700' : 'bg-ice-300 text-frost-700'}`}>
                          {cert.status === 'active' ? 'In place' : 'In progress'}
                        </span>
                      </div>
                      <p className="text-xs text-frost-700 leading-relaxed font-inter">{cert.desc}</p>
                      {cert.detail && (
                        <p className="text-[11px] text-ink-900 leading-relaxed font-mono mt-2 pt-2 border-t border-ice-300">{cert.detail}</p>
                      )}
                    </div>
                  </div>
                </div>
              </FadeUpItem>
            ))}
          </FadeUpGrid>
        </div>
      </section>

      <section className="py-16 md:py-24 border-t border-ice-300" data-testid="commitments">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeUp className="mb-12">
            <SectionLabel number="02" text="Our Commitments" />
            <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900">What we guarantee on every shipment.</h2>
          </FadeUp>
          <FadeUpGrid className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            {COMMITMENTS.map(item => (
              <FadeUpItem key={item.title}>
                <div className="flex items-start gap-4" data-testid={`commitment-${item.title.split(' ')[0].toLowerCase()}`}>
                  <div className="w-10 h-10 bg-white border border-ice-300 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                    <item.icon size={18} className="text-neon-700" />
                  </div>
                  <div>
                    <h3 className="font-fraunces text-lg text-ink-900 mb-2">{item.title}</h3>
                    <p className="text-sm text-frost-700 leading-relaxed font-inter">{item.desc}</p>
                  </div>
                </div>
              </FadeUpItem>
            ))}
          </FadeUpGrid>
        </div>
      </section>

      <section className="py-16 md:py-24 border-t border-ice-300" data-testid="practices">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            <div>
              <SectionLabel number="03" text="Aquaculture Practices" />
              <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900 mb-6">Responsible aquaculture at farm level.</h2>
              <p className="text-frost-700 leading-relaxed mb-8 font-inter">We operate our own prawn farms and processing facilities in {PLANT_LOCATION}, alongside partnerships with certified operations in other leading prawn-producing regions. The practices below represent the operating standards we hold across our own facilities and require of our partners, subject to ongoing third-party audit.</p>
              <div className="space-y-4">
                {PRACTICES.map(p => (
                  <div key={p.title} className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-neon-500 flex-shrink-0 mt-2" />
                    <div>
                      <span className="text-sm font-semibold text-ink-900 font-inter">{p.title} — </span>
                      <span className="text-sm text-frost-700 font-inter">{p.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <figure className="relative rounded-xl overflow-hidden aspect-[16/9] lg:aspect-[4/3] border border-ice-300 bg-frost-900">
                <img src={PROFILE_IMGS.paddleWheelAeration} alt="Paddle-wheel aerators running on a prawn pond at sunset" loading="lazy" className="absolute inset-0 w-full h-full object-cover object-[68%_center]" />
                <div className="absolute inset-0 bg-gradient-to-t from-frost-900/85 via-transparent to-transparent" />
                <figcaption className="absolute bottom-0 left-0 right-0 p-4">
                  <p className="font-fraunces text-white text-base">Paddle-wheel aeration · 24-hour monitoring</p>
                  <p className="text-white/75 text-xs font-inter mt-0.5">Continuous dissolved-oxygen control — the foundation of consistent prawn quality and low-stress harvest.</p>
                </figcaption>
              </figure>
              <div className="bg-white border border-ice-300 rounded-xl p-4 shadow-sm">
                <p className="text-xs font-semibold tracking-[0.2em] uppercase text-neon-700 font-inter mb-2">Our farms & plants</p>
                <h3 className="font-fraunces text-base text-ink-900 mb-2">North Rajupalem, Nellore</h3>
                <p className="text-xs text-frost-700 font-inter leading-relaxed">Kodavaluru, Andhra Pradesh, India. Farming, processing, and cold storage.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 border-t border-ice-300 bg-white" data-testid="farm-traceability">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeUp className="mb-10">
            <SectionLabel number="04" text="BAP-Certified Farms" />
            <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900 mb-3">Farm-to-processor traceability.</h2>
            <p className="text-frost-700 font-inter max-w-3xl">{FARM_INTRO}</p>
          </FadeUp>
          <FadeUpGrid className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {FARM_FEATURES.map(item => (
              <FadeUpItem key={item.title}>
                <figure className="bg-ice-100 border border-ice-300 rounded-xl overflow-hidden h-full">
                  <div className="aspect-[16/10] overflow-hidden">
                    <img src={item.img} alt={item.alt} loading="lazy" className="w-full h-full object-cover object-top" />
                  </div>
                  <figcaption className="p-4">
                    <p className="font-fraunces text-base text-ink-900">{item.title}</p>
                    <p className="text-xs text-frost-700 font-inter mt-1">{item.sub}</p>
                  </figcaption>
                </figure>
              </FadeUpItem>
            ))}
          </FadeUpGrid>
          <FadeUp className="mt-8 bg-frost-900 rounded-xl p-6 sm:p-8">
            <p className="text-xs font-semibold tracking-[0.2em] uppercase text-neon-500 font-inter mb-5">What BAP farm certification covers</p>
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {BAP_FARM_COVERS.map(c => (
                <div key={c.title}>
                  <dt className="font-fraunces text-lg text-white mb-1">{c.title}</dt>
                  <dd className="text-sm text-frost-500 font-inter leading-relaxed">{c.desc}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-frost-500 font-inter mt-6 pt-5 border-t border-white/10">Two farms certified to the BAP Farm Standard, Issue 3.1 — one audited by Intertek (valid to July 2027), one by LRQA (valid to February 2027).</p>
          </FadeUp>
        </div>
      </section>

      <section className="py-16 md:py-24 border-t border-ice-300" data-testid="csr-record">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeUp className="mb-10">
            <SectionLabel number="05" text="Responsible Sourcing" />
            <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900 mb-3">Our record.</h2>
            <p className="text-frost-700 font-inter max-w-3xl">{CSR_INTRO}</p>
          </FadeUp>
          <FadeUpGrid className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {CSR_RECORD.map(item => (
              <FadeUpItem key={item.id}>
                <article className="bg-white border border-ice-300 border-t-2 border-t-neon-700 rounded-xl p-6 h-full shadow-sm" data-testid={`csr-${item.id}`}>
                  <p className="text-xs font-semibold tracking-[0.2em] uppercase text-neon-700 font-inter mb-2">{item.label}</p>
                  <p className="font-fraunces text-4xl text-ink-900 mb-3">
                    {item.figure}
                    {item.figureLabel && <span className="text-sm font-inter text-frost-700 ml-2 align-middle">{item.figureLabel}</span>}
                  </p>
                  <p className="text-sm text-frost-700 leading-relaxed font-inter">{item.body}</p>
                  <div className={`grid gap-2 mt-4 ${item.images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {item.images.map(img => (
                      <div key={img.src} className={`rounded-lg overflow-hidden border border-ice-300 ${item.images.length > 1 ? 'aspect-[4/3]' : 'aspect-[16/9]'}`}>
                        <img src={img.src} alt={img.alt} loading="lazy" className="w-full h-full object-cover object-top" />
                      </div>
                    ))}
                  </div>
                  {item.note && <p className="text-xs text-frost-700 leading-relaxed font-inter mt-3">{item.note}</p>}
                </article>
              </FadeUpItem>
            ))}
          </FadeUpGrid>
          <FadeUp className="mt-6 flex items-start gap-3 bg-white border border-ice-300 rounded-xl p-5 shadow-sm">
            <Shield size={18} className="text-neon-700 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-frost-700 font-inter leading-relaxed">{CSR_REPORT_NOTE} <Link href="/contact" className="text-neon-700 underline hover:text-neon-800">Request the report</Link>.</p>
          </FadeUp>
        </div>
      </section>

      {/* NEEDS REVIEW: all commitments below describe Indo Aquatic Ltd's own trading conduct as importer/distributor — confirm accuracy with a director before publishing. Do not add named standards (ETI Base Code, SEDEX, SSC, GDST, MarinTrust, etc.) or a Modern Slavery Statement claim unless Indo Aquatic has actually adopted/signed them. */}
      <section className="py-16 md:py-24 border-t border-ice-300" data-testid="ethical-sourcing">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeUp className="mb-12">
            <SectionLabel number="06" text="Ethical Trading" />
            <h2 className="font-fraunces text-3xl sm:text-4xl text-ink-900 mb-3">How we expect our supply chain to operate.</h2>
            <p className="text-frost-700 font-inter max-w-2xl">As the UK supplier and producer, Indo Aquatic is responsible for the conduct of the supply chain we sell into. These are the standards we hold ourselves and our suppliers to.</p>
          </FadeUp>
          <FadeUpGrid className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            {ETHICAL_COMMITMENTS.map(item => (
              <FadeUpItem key={item.title}>
                <div className="flex items-start gap-4" data-testid={`ethical-${item.title.split(' ')[0].toLowerCase()}`}>
                  <div className="w-10 h-10 bg-white border border-ice-300 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                    <item.icon size={18} className="text-neon-700" />
                  </div>
                  <div>
                    <h3 className="font-fraunces text-lg text-ink-900 mb-2">{item.title}</h3>
                    <p className="text-sm text-frost-700 leading-relaxed font-inter">{item.desc}</p>
                  </div>
                </div>
              </FadeUpItem>
            ))}
          </FadeUpGrid>
        </div>
      </section>

      <section className="py-16 border-t border-ice-300" data-testid="documentation">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <SectionLabel number="07" text="Documentation" />
            <h2 className="font-fraunces text-3xl text-ink-900 mb-3">Available for every product, every order.</h2>
            <p className="text-frost-700 font-inter max-w-2xl">We don't ask buyers to request documentation weeks in advance. Everything listed below is available as standard, issued with or before shipment.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              "Full technical spec sheet per SKU",
              "Nutritional information (per 100g)",
              "Allergen declaration",
              "HACCP process documentation",
              "Country of origin certificate",
              "Health certificate (EU-equivalent)",
              "Cold chain temperature record",
              "Full traceability reference",
              "Packaging and labelling spec",
            ].map(doc => (
              <div key={doc} className="flex items-center gap-3 bg-white border border-ice-300 rounded-lg px-4 py-3 shadow-sm">
                <CheckCircle size={14} className="text-neon-500 flex-shrink-0" />
                <span className="text-sm text-frost-700 font-inter">{doc}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-neon-700">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-fraunces text-3xl text-white mb-3">All documents available.</h2>
          <p className="text-white/90 mb-8 font-inter">We'll send you the complete documentation set for any product in our range. Procurement, QA, and technical teams only — no marketing materials.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/contact" className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-frost-900 hover:bg-ink-900 text-white font-medium rounded-md transition-colors font-inter" data-testid="sustainability-contact-btn">
              Contact us <ArrowRight size={14} />
            </Link>
            <Link href="/about" className="inline-flex items-center justify-center gap-2 px-7 py-3.5 border border-white/40 text-white hover:bg-white/10 font-medium rounded-md transition-colors font-inter">
              About Indo Aquatic
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
