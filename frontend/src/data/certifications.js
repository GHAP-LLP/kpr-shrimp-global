// Single source of truth for certification status, rendered on the homepage
// strip, the About grid, and the Sustainability roadmap. Update status here
// and every page stays consistent.
//
// `detail` carries the standard issue, grade, auditor and expiry from the
// Dec 2026 company profile. Certificate, facility and approval NUMBERS are
// deliberately left out (they identify the group companies — see the naming
// rule in src/data/company.js); they are recorded in
// private/company-profile/PROFILE.md. `badge` is the short line shown on the
// Home and About cards (CertCard). Update the "valid to" dates on renewal.
// `logo` is no longer rendered: the seal graphics were retired in Dec 2026.
export const CERTIFICATIONS = [
  { id: 'haccp', logo: '/images/certs/haccp.png', name: 'HACCP', sub: 'Critical Control Points', desc: 'Hazard Analysis Critical Control Point system in place across all processing operations, with Government of India (Export Inspection Council) export approval.', detail: 'Intertek audited · Export approval valid to Oct 2028', badge: 'Export approval valid to Oct 2028', status: 'held', highlight: false },
  { id: 'brc', logo: '/images/certs/brc.png', name: 'BRCGS Food Safety', sub: 'Issue 9 · Grade A', desc: 'BRCGS Global Standard for Food Safety, Issue 9 — Grade A, held by our primary processing unit.', detail: 'Issue 9 · Grade A · Intertek (UKAS accredited) · Valid to May 2027', badge: 'Intertek · Valid to May 2027', status: 'held', highlight: true },
  { id: 'bap', logo: '/images/certs/bap.png', name: 'BAP Certified', sub: 'Best Aquaculture Practices', desc: 'Best Aquaculture Practices — independently audited at both processing and farm level, including an unannounced processing audit.', detail: 'Processing Standard Issue 5.1 · Intertek · Valid to Jan 2028 — Farm Standard Issue 3.1 on two farms · Intertek, valid to Jul 2027 · LRQA, valid to Feb 2027', badge: 'Processing + two farms · Intertek / LRQA', status: 'held', highlight: false },
  { id: 'iso22000', logo: '/images/certs/iso22000.png', name: 'ISO 22000', sub: 'Food Safety Management', desc: 'International food safety management system standard. Held across processing operations.', status: 'held', highlight: false },
  { id: 'fssc22000', logo: '/images/certs/fssc22000.png', name: 'FSSC 22000', sub: 'Food Safety System', desc: 'Food Safety System Certification — built on ISO 22000 with additional sector-specific requirements.', status: 'held', highlight: false },
  { id: 'fda', logo: '/images/certs/fda.png', name: 'FDA Registered (US)', sub: 'US Market Registration', desc: 'Facilities registered with the US Food & Drug Administration for export to the US market.', detail: 'FSMA compliant · 2026 registration', badge: 'FSMA compliant · 2026', status: 'held', highlight: false },
  { id: 'halal', logo: '/images/certs/halal.png', name: 'Halal Certified', sub: 'Processing Lines', desc: 'Halal certification held across applicable processing lines and finished products.', detail: 'MS 1500:2019 & GSO 2055-1:2015 · Halal India · Valid to Mar 2029', badge: 'Halal India · Valid to Mar 2029', status: 'held', highlight: false },
  { id: 'asc', logo: '/images/certs/asc.png', name: 'ASC Certified', sub: 'Responsible Aquaculture', desc: 'Aquaculture Stewardship Council — environmental and social responsibility standard. Held across our primary supply operations.', status: 'held', highlight: true },
  // Marked as held per team instruction, Sep 2026 meeting follow-up.
  { id: 'eu-approval', logo: '/images/certs/eu-approval.png', name: 'EU Approved', sub: 'EU Market Approval', desc: 'EU establishment approval for export to EU markets.', status: 'held', highlight: false },
];
