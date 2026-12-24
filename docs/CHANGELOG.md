# Changelog

One entry per calendar date, summarizing that day's work across the whole project. Format per day:

- **Summary** — one or two lines, the overall theme of the day.
- **What we worked on** — narrative bullets of areas touched.
- **What changed** — concrete changes made (files, configs, deployments, decisions).
- **Pending / Next steps** — checklist of what's left open, carried forward until done.

---

## 2026-12-24

### Summary
Loaded the Indo Aquatic Ltd Company Profile (13-page PDF) into the website: real photography, the three-generations story, facilities, certification detail, buyers, the CSR record and the enquiry-to-shipment process.

### What we worked on
- Read every page of the profile and cropped its photos and buyer logos out of the page images.
- Checked the profile against the site's standing rules and asked the owner where they conflict.

### What changed
- [x] New `frontend/src/data/company.js` — single source for all profile-derived content.
- [x] New components: `StatsBand`, `BuyersSection`, `HowWeWork`.
- [x] Home: company promise band, headline figures, "Our Buyers", two extra why-points, real photos.
- [x] About: rewritten around the profile — three generations, facilities and packaging galleries, buyers, how we work.
- [x] Sustainability: certification issue/grade/auditor/expiry, BAP farm traceability, "Our record" CSR section.
- [x] Contact: enquiry invitation, 24-hour sales response, four-step process.
- [x] Products: Black Tiger noted in the raw range; cuttlefish, squid and fin-fish named in the wider range.
- [x] 36 real images added under `frontend/public/images/{facility,farm,product,csr,buyers}/`; three stock placeholders retired from `images.js`.
- [x] Owner decisions (see CLAUDE.md "Content caveats"): group / company / family names, certificate numbers and the plant postal address stay off the site for now and are stored in the git-ignored `private/company-profile/`; buyer names and logos are shown; ISO 22000, FSSC 22000, ASC and EU Approved stay listed.

- [x] Design pass (owner approved): dark token `frost-900` moved from slate `#1E293B` to deep navy `#0C2340` (contrast with orange and muted text improves); Home leads with real hero photos, a buyer logo strip and the family story before certifications; certification seals replaced by text cards (`CertCard`); About gets jump links and swipeable photo rows on phones.
- [x] New unlisted page `/for-suppliers` (director's brief): a supplier-facing profile of Indo Aquatic for producers and packers in other countries, about IAL only. The first, text-led version was rejected by the owner as "too much information", so it was rebuilt around an interactive supply map (pick where you produce and a market; routes and that market's buyers appear), photo tiles for the range, an "Are we a fit?" checklist and a four-step track. No nav or footer link, not in the sitemap, `noindex`. Prints as a five-page A4 PDF (copies in the git-ignored `private/supplier-profile/`). New: `src/components/suppliers/`, `src/data/supplyMap.js`, `public/images/world-dots.svg`, `scripts/gen-world-dots.mjs`; the contact form gained a "Supplying to Indo Aquatic" enquiry type.

### Pending / Next steps
- [x] Deployed to production (iaquatic.com) via preview → promote. Previous production deployment for rollback: `frontend-lbzjdkzw8-prashanthketha-9745s-projects.vercel.app`.
- [x] `/for-suppliers` deployed to production (iaquatic.com/for-suppliers) via preview → promote. Previous production deployment for rollback: `frontend-gukfet0kv-prashanthketha-9745s-projects.vercel.app`.
- [ ] Branch `company-profile-site-update` is pushed but not merged into `main`.
- [ ] Pacific Seafood is shown by name only: the logo in the PDF is white-on-cream and unusable. Supply a proper logo file.
- [ ] The profile says direct FCL Nellore → UK port and does not mention UK cold storage at Grimsby / Hull or a wider partner network, both of which the site still states. Confirm which is current.
- [ ] `private/` is local only (not in git) — keep a backup of the folder.
- [ ] `/for-suppliers` for the director to confirm: Canada is named but the profile evidences only US buyers; the four producing regions on the map are illustrative; the four steps and the "what we look for" list were drafted from existing site statements, not a written IAL procedure; the hero photo is stock.
- [ ] `/for-suppliers` uses "supplier" both for IAL and for the reader; the owner chose to leave the wording as is for now (24 Dec).

---

## 2026-08-26

### Summary
First working session in the local IDE after migrating off the remote/Emergent setup. Focus: figure out what's actually true about the project (docs were stale), clean up leftover cruft, confirm what's actually live, and set up ongoing documentation.

### What we worked on
- Reviewed the real project structure vs. what `CLAUDE.md` claimed (found it was describing an old CRA/CRACO/React Router stack that no longer exists).
- Investigated whether Emergent-platform tooling was still needed anywhere in the codebase.
- Checked what's actually deployed and reachable — frontend (Vercel) and backend (Render).
- Set up this `docs/` system for ongoing tracking.

### What changed
- [x] Corrected `CLAUDE.md` to describe the real stack: Next.js 15 App Router, file-based routing under `frontend/app/`, no more CRACO/React Router.
- [x] Removed unused Emergent-era dependencies: `@craco/craco`, `@emergentbase/visual-edits` (frontend), `emergentintegrations` (backend), and the `.emergent/` config folder. Regenerated `yarn.lock` via `corepack yarn install`.
- [x] Confirmed the live frontend URL: `https://frontend-mu-nine-84.vercel.app` (verified via `vercel login` + `vercel project ls`/`inspect`, content matches this repo).
- [x] Confirmed `www.indoaquaticltd.com` (used in `robots.txt`/`sitemap.xml`) is not connected to anything yet — DNS doesn't resolve.
- [x] Confirmed there is no live backend — `render.yaml` exists but no Render service has been created, no MongoDB provisioned, nothing wired up yet.
- [x] Flagged `frontend/src/components/SEO.jsx` as likely dead code (not imported anywhere; superseded by `frontend/src/lib/metadata.js`).
- [x] Set up `docs/` folder: this changelog, `decisions.md`, `roadmap.md`, and per-area living docs (frontend, backend, infra, SEO, design, marketing, analytics, legal, QA).

### Pending / Next steps
- [ ] Create the actual Render service from `render.yaml`; provision MongoDB; set `MONGO_URL`/`CORS_ORIGINS`.
- [ ] Connect `www.indoaquaticltd.com` to the Vercel deployment.
- [ ] Wire frontend forms (Contact, Request a Sample) to a real backend once it exists.
- [ ] Decide whether to delete `frontend/src/components/SEO.jsx`.
- [ ] Design real backend endpoints beyond the `/api/status` scaffold.
