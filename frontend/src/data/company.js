// Company profile content — taken from the Indo Aquatic Ltd Company Profile
// (Dec 2026) and shared by the Home, About, Sustainability and Contact pages.
//
// NAMING RULE (owner decision, reaffirmed 24 Dec 2026): do not name the group
// company, the processing company or the family here, and do not add
// certificate / approval / facility numbers or the plant's postal address.
// Those details are kept off the site in the git-ignored
// `private/company-profile/PROFILE.md`. Location is village level at most.

export const PLANT_LOCATION = 'North Rajupalem, Kodavaluru, Nellore, Andhra Pradesh';

export const COMPANY_STATEMENT = 'Premium Indian seafood, delivered to the UK & European market — with full traceability and a verified record of responsible sourcing.';

export const COMPANY_PROMISE = 'Responsibly sourced seafood that your customers — and your compliance team — can trust.';

export const COMPANY_STATS = [
  { value: '2,000+', label: 'Jobs supported' },
  { value: '1,000+', label: 'Women across the supply chain' },
  { value: '2', label: 'Processing units, Andhra Pradesh' },
  { value: '10+', label: 'Years export experience' },
];

export const SUPPLY_STATS = [
  { value: '24 hrs', label: 'Quote response' },
  { value: 'FCL', label: 'Direct container loads, Nellore to UK' },
  { value: '−18 °C', label: 'Cold chain maintained' },
  { value: '10+', label: 'Years export experience' },
];

// ── Photography (real photos of the group's farms and processing units) ────
const F = '/images/facility';
const FARM = '/images/farm';

export const PROFILE_IMGS = {
  plantExteriorDusk: `${F}/plantExteriorDusk.jpg`,
  plantExteriorSunset: `${F}/plantExteriorSunset.jpg`,
  productionFloor: `${F}/productionFloor.jpg`,
  peelingDeveining: `${F}/peelingDeveining.jpg`,
  gradingSorting: `${F}/gradingSorting.jpg`,
  iqfTunnel: `${F}/iqfTunnel.jpg`,
  processingGrading: `${F}/processingGrading.jpg`,
  conveyorFeed: `${F}/conveyorFeed.jpg`,
  peelingHall: `${F}/peelingHall.jpg`,
  retailPackaging: `${F}/retailPackaging.jpg`,
  productOnBelt: `${F}/productOnBelt.jpg`,
  bagSealing: `${F}/bagSealing.jpg`,
  cartonSealing: `${F}/cartonSealing.jpg`,
  coldStoreDispatch: `${F}/coldStoreDispatch.jpg`,
  coldStoreRacking: `${F}/coldStoreRacking.jpg`,
  paddleWheelAeration: `${FARM}/paddleWheelAeration.jpg`,
  pondPerimeter: `${FARM}/pondPerimeter.jpg`,
  biosecurityFencing: `${FARM}/biosecurityFencing.jpg`,
  onSiteTechnician: `${FARM}/onSiteTechnician.jpg`,
  pdPostPeel: '/images/product/pdVannameiPostPeel.jpg',
  pdGraded: '/images/product/pdVannameiGraded.jpg',
};

// ── Three generations ──────────────────────────────────────────────────────
export const GENERATIONS = [
  {
    label: 'First generation · The farmers',
    title: 'Roots in the water',
    body: "Our family's connection to aquaculture goes back generations. Our grandparents worked the brackish tidal ponds of Nellore — reading water quality by sight, knowing the season by the tides, and raising prawns the way their own elders had. No factory, no manual. Just knowledge passed hand to hand, harvest to harvest.",
  },
  {
    label: 'Second generation · The processors',
    title: 'From the pond floor to the peeling shed',
    body: "Our parents' generation grew up on the farms and went further — building peeling sheds, learning the discipline of post-harvest handling, food safety and cold chain. The family's processing business grew out of that effort: not as a corporate venture, but as a family extending what it already knew into what buyers were beginning to need. The workforce grew to over a thousand. The relationships with farms, suppliers and buyers became the bedrock they still are today.",
  },
  {
    label: 'Third generation · Today',
    title: 'Taking the family to market',
    body: 'We are the third generation — and we were raised inside this industry. We know the ponds, the sheds, the paperwork and the cold rooms. Our export processing unit was built to bring international certification to what the family already did well. Indo Aquatic Ltd in the UK is the next step of the same journey: not a new business built from scratch, but a family heritage arriving at a new market — with everything that heritage carries in terms of knowledge, care and accountability.',
  },
];

export const FAMILY_QUOTE = {
  text: 'Our grandparents raised these prawns. Our parents built the sheds and learned the craft of processing. We grew up watching both. When we say we know this product — we mean it in the way only a family can.',
  attribution: 'The family behind Indo Aquatic · Nellore, Andhra Pradesh',
};

// ── Facilities ─────────────────────────────────────────────────────────────
export const FACILITY_INTRO = 'Two certified processing units in Nellore, Andhra Pradesh — purpose-built for premium export, operating to BRCGS Grade A and BAP standards.';

export const FACILITY_HERO = {
  img: PROFILE_IMGS.productionFloor,
  alt: 'Production floor at the North Rajupalem processing unit, with staff in full PPE at stainless-steel lines',
  caption: 'Production floor — North Rajupalem processing unit',
};

export const FACILITY_GALLERY = [
  { img: PROFILE_IMGS.peelingDeveining, title: 'Peeling & deveining', sub: 'Full PPE · HACCP-controlled', alt: 'Staff in full PPE peeling and deveining prawns by hand' },
  { img: PROFILE_IMGS.gradingSorting, title: 'IQF grading & sorting', sub: 'Cold chain SOP posted · Traceability at every stage', alt: 'Prawns being graded and sorted on a mesh belt' },
  { img: PROFILE_IMGS.iqfTunnel, title: 'IQF blast freezing', sub: '−35 °C tunnel · Preserves texture & colour', alt: 'Prawns entering an IQF blast-freezing tunnel' },
  { img: PROFILE_IMGS.conveyorFeed, title: 'Automated conveyor feed', sub: 'Continuous production capacity', alt: 'Inclined conveyor feeding prawns into the processing line' },
  { img: PROFILE_IMGS.peelingHall, title: 'Peeling hall', sub: 'High-capacity dedicated peeling floor', alt: 'Rows of staff working in the dedicated peeling hall' },
  { img: PROFILE_IMGS.retailPackaging, title: 'Retail packaging', sub: 'Custom pack sizes to buyer specification', alt: 'Staff filling retail bags of frozen prawns from a multihead weigher' },
];

export const APPROVED_ACTIVITIES = ['Raw · IQF / block freezing', 'Cooked & peeled · IQF', 'Peeled & cooked · IQF'];

export const PACKAGING_STEPS = [
  { img: PROFILE_IMGS.productOnBelt, title: 'Product on belt', sub: 'PD vannamei, pre-freeze', alt: 'Peeled and deveined vannamei prawns laid out on a belt before freezing' },
  { img: PROFILE_IMGS.bagSealing, title: 'Bag sealing', sub: 'Retail & bulk format lines', alt: 'A bag of prawns being sealed on the packing line' },
  { img: PROFILE_IMGS.cartonSealing, title: 'Carton sealing', sub: 'Export-spec cartons, labelled to order', alt: 'Staff packing bags into export cartons' },
  { img: PROFILE_IMGS.coldStoreDispatch, title: 'Cold store dispatch', sub: 'Palletised & wrapped for FCL', alt: 'A wrapped pallet of cartons being moved in the cold store' },
];

export const COLD_STORE = {
  img: PROFILE_IMGS.coldStoreRacking,
  alt: 'Racked cold store filled with palletised export cartons',
  title: 'Cold store & export warehouse',
  sub: 'Fully racked storage at −18 °C · Palletised FCL loads ready for dispatch · Capacity for advance production scheduling',
};

export const SHIPMENT_DOCS = ['Certificate of Origin', 'Health Certificate', 'Packing List', 'Commercial Invoice', 'Bill of Lading', 'Certification compliance records'];

// ── Farms ──────────────────────────────────────────────────────────────────
export const FARM_INTRO = 'Our group farms L. vannamei on BAP-certified ponds in Nellore district — controlled aeration, water quality monitoring and biosecurity from seed to harvest. BAP farm certification covers responsible environmental, social and food-safety practices, audited independently by Intertek and LRQA.';

export const FARM_FEATURES = [
  { img: PROFILE_IMGS.pondPerimeter, title: 'Secured pond perimeter', sub: 'Fenced bund, active aeration', alt: 'Fenced prawn pond with a paddle-wheel aerator running' },
  { img: PROFILE_IMGS.biosecurityFencing, title: 'Biosecurity fencing', sub: 'No unauthorised access, full pond control', alt: 'Biosecurity fencing running along the edge of a prawn pond' },
  { img: PROFILE_IMGS.onSiteTechnician, title: 'On-site technician', sub: 'Daily water quality, feed & biomass records', alt: 'Farm technician standing beside a prawn pond holding a record folder' },
];

export const BAP_FARM_COVERS = [
  { title: 'Environmental', desc: 'Effluent management, mangrove protection, responsible chemical use.' },
  { title: 'Social', desc: 'Worker welfare, no child labour, community relations.' },
  { title: 'Food safety', desc: 'Antibiotic-free protocols, traceability, disease-free seed sourcing.' },
  { title: 'Animal welfare', desc: 'Stocking density, low-stress harvest, oxygen management.' },
];

// ── Buyers (names and logos approved for the site by the owner, 24 Dec 2026)
const B = '/images/buyers';
export const BUYERS_INTRO = "Our group's export-grade product is trusted by some of the most respected names in the UK and international seafood trade — from specialist distributors to global retail and food service chains.";

export const BUYERS = [
  { name: 'Nordic Seafood', logo: `${B}/nordic-seafood.png`, desc: 'Specialist seafood distributor — UK & Europe', dark: true },
  { name: 'Yearsley Food', logo: `${B}/yearsley-food.png`, desc: 'Leading UK frozen food distributor & logistics' },
  { name: 'Kroger', logo: `${B}/kroger.png`, desc: 'Global retail leader — USA & international markets' },
  { name: 'Choice Canning Co.', logo: `${B}/choice-canning.png`, desc: 'Seafood canning & food manufacturing' },
  { name: "Fisherman's Choice", logo: `${B}/fishermans-choice.png`, desc: 'UK seafood retail & food service brand' },
  { name: 'Hillcrest Food', logo: `${B}/hillcrest-food.png`, desc: 'Frozen food distributor — UK trade' },
  { name: 'Thalassa Seafoods', logo: `${B}/thalassa-seafoods.png`, desc: 'Specialist seafood importer & wholesaler' },
  { name: 'Dayseaday', logo: `${B}/dayseaday.png`, desc: 'Fresh & frozen fish products distributor' },
  // The profile's Pacific Seafood mark is white-on-cream and unusable as an
  // image, so the name is set in type until a proper logo file is supplied.
  { name: 'Pacific Seafood', logo: null, desc: 'Leading North American seafood company' },
  { name: 'Bowl & Basket', logo: `${B}/bowl-and-basket.png`, desc: 'ShopRite own-brand — major US retail chain' },
];

export const BUYERS_NOTE = 'We work with additional leading distributors and retailers across the UK and Europe. References and trade history are available to qualified buyers on request.';

// ── Why partner / how we work ──────────────────────────────────────────────
export const WHY_PARTNER = [
  { id: 'integrated', title: 'Vertically integrated', desc: 'Our group owns its processing units and sources directly from farms — no middlemen, full chain of custody, honest pricing.' },
  { id: 'fcl', title: 'Direct FCL shipments', desc: 'Full container load, Nellore to UK ports. Advance scheduling, consistent lead times, no consolidation delays.' },
  { id: 'uk-team', title: 'UK-based team', desc: 'UK-registered entity with local sales and operations. Same time zone, responsive on queries, no language barriers.' },
  { id: 'audit-ready', title: 'Audit-ready documentation', desc: 'Complete export documentation pack on every shipment. CSR and workforce records available to procurement teams on request.' },
];

export const WORK_STEPS = [
  { step: '1', title: 'Enquiry', desc: 'Share your spec — species, size, volume, format, labelling. We respond within 24 hours with pricing and availability.' },
  { step: '2', title: 'Samples & approval', desc: 'We dispatch a sample shipment for your QA team. Certificate pack — BRCGS, BAP, Halal, FDA — provided upfront.' },
  { step: '3', title: 'Production & FCL', desc: 'Your order is scheduled at our certified processing unit. Full container loaded at Nellore, direct to UK port — no consolidation.' },
  { step: '4', title: 'Docs & delivery', desc: 'Full document pack issued: Certificate of Origin, Health Certificate, Bill of Lading, Packing List, Invoice and all certification records.' },
];

export const WORK_INTRO = 'From first contact to your first container, our process is simple, transparent and built around your compliance needs.';

export const ENQUIRY_INVITE = 'We welcome enquiries from distributors, buyers and food service operators — whether for a trial shipment, a price schedule or a long-term supply arrangement. We will also share our full CSR Report on request.';

// ── Responsible sourcing record (CSR) ──────────────────────────────────────
const C = '/images/csr';
export const CSR_INTRO = "UK retailers and food service buyers face growing scrutiny on supply-chain ethics. Our group's independently documented CSR programme gives you something most competitors can't offer: a supplier whose social record you can verify — with named hospital partners, dated events and real outcomes.";

export const CSR_RECORD = [
  {
    id: 'women',
    label: "Women's employment",
    figure: '1,000+',
    body: "Women employed across the full group supply chain — peeling sheds, processing units, farming, packaging and logistics. The majority are from local North Rajupalem communities and migrant populations, gaining financial independence and workplace dignity. Women's health awareness camps run in collaboration with NGOs (CAMEL & SARDS, 7 Mar 2026).",
    note: 'The programme includes POSH (Prevention of Sexual Harassment) awareness, health rights and welfare — delivered through the EU-linked Shrimp Synergy Project, SARDS and CAMEL NGOs.',
    images: [
      { src: `${C}/womensCamp1.jpg`, alt: "Women's health awareness camp in session" },
      { src: `${C}/womenWorkers1.jpg`, alt: 'Women in full PPE grading prawns at the processing unit' },
    ],
  },
  {
    id: 'healthcare',
    label: 'Community healthcare',
    figure: '4+',
    figureLabel: 'health camps in 2026',
    body: "Blood donation — Indian Red Cross Society, 5 Jun 2026: 50 units collected. Eye camp — Dr. Agarwal's Eye Hospital, 6 Aug 2026: 102 screened. Dental camp — Narayana Dental Hospital, 9 Sep 2026. General health camp — Government Hospital, 7 May 2026. All open to employees and the local community.",
    images: [
      { src: `${C}/healthCamp2.jpg`, alt: 'Eye camp team standing beside the hospital partner banner' },
    ],
  },
  {
    id: 'education',
    label: 'Education & infrastructure',
    figure: '200+',
    figureLabel: 'students benefiting',
    body: "50 school benches donated to Yellayapalem and Padmanabha Satram Government Schools, benefiting 200+ students. New student restroom facilities built at both schools — improving sanitation and supporting girls' attendance in underserved coastal communities.",
    note: 'School repair works funded by the group — classroom furniture, sanitation blocks and infrastructure improvements directly benefiting students and their families.',
    images: [
      { src: `${C}/restroomBefore.jpg`, alt: 'School restroom block before the repair works' },
      { src: `${C}/restroomAfter.jpg`, alt: 'School restroom block after the repair works' },
    ],
  },
  {
    id: 'safety',
    label: 'Worker safety',
    figure: 'OHC',
    figureLabel: 'on-site health centre',
    body: 'On-site Occupational Health Centre with pharmacy and medicines for all workers. First aid training and workplace safety awareness delivered in partnership with Medicover Hospitals on 5 Feb 2026 and 6 Jun 2026 — CPR, emergency response and safety preparedness.',
    images: [
      { src: `${C}/firstAidTraining.jpg`, alt: 'CPR being demonstrated during a first aid training session' },
    ],
  },
];

export const CSR_REPORT_NOTE = 'Our CSR activities are documented in a published Corporate Social Responsibility & Community Impact Report. We are happy to share this with procurement and compliance teams on request.';
