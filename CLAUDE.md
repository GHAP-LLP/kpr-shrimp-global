# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Indo Aquatic (repo: kpr-shrimp-global) — a B2B marketing website for a UK-based frozen shrimp importer/distributor. Frontend deploys to Vercel **manually via the CLI from `frontend/`** (see docs/infrastructure.md — git pushes do not deploy), backend (FastAPI + MongoDB Atlas) to Render (`render.yaml`, service `kpr-shrimp-backend`). The contact form POSTs to the backend (legacy sample/document-request endpoints remain server-side only), which stores enquiries in Mongo and emails the team via Resend. An admin dashboard lives at `/admin` (JWT cookie auth).

**Vocabulary rule: the site says "prawn(s)", the UK trade term** (business decision, Sep 2026, reversing the earlier shrimp-only rule on SEO evidence). "Shrimp" appears exactly once as a secondary keyword in the root title/description for international search. Category slugs are frozen-raw-prawns / cooked-prawns; interim *-shrimp slugs 301-redirect in next.config.js.
**Positioning (Sep 2026 meeting): "leading seafood supplier in the UK & EU"** — not "UK's shrimp specialist" and not "best" (unsubstantiated superlative). Shrimp stays the core range within a seafood-wide identity. Further meeting decisions baked into the site: no product spec tables or sizes/packs on product pages, no count-size guide, no Resources or Request-a-Sample pages (301 → /contact), "Contact us" is the only CTA site-wide, sectors has no nav dropdown, a floating WhatsApp button (`src/components/WhatsAppButton.jsx` — number pending confirmation) renders on every page, and enquiry emails default to omar@iaquatic.com (`ADMIN_NOTIFICATION_EMAIL`).

## Commands

### Frontend
```bash
cd frontend
yarn start        # dev server on port 3000 (npx next dev also works)
yarn build        # production build (npx next build also works)
```

### Backend
```bash
cd backend
uvicorn server:app --reload --port 8000
```

### Backend tests
```bash
cd backend
pytest            # all tests (mocked Mongo — no database needed)
pytest tests/test_enquiries.py::test_contact_enquiry_stored  # single test
```
On this machine Python is at `$env:LOCALAPPDATA\Programs\Python\Python311\python.exe` (`python` alone resolves to the Microsoft Store stub).

### Install dependencies
```bash
cd frontend && yarn install
cd backend && pip install -r requirements.txt
```

## Architecture

### Frontend
- **Next.js 15 (App Router)** — `next.config.js` adds the `@` → `src/` webpack alias, disables ESLint during builds, **rewrites `/api/*` to the Render backend** (so forms work same-origin with no CORS and no env var required; `NEXT_PUBLIC_API_URL` overrides), and **301-redirects the interim prawn slugs and retired variant slugs**.
- **`@` alias** resolves to `src/` — use `@/components/Foo` not `../../components/Foo`.
- **Routing** — file-based under `frontend/app/`. Dynamic pages: `app/products/[category]`, `app/products/[category]/[variant]`, `app/sectors/[sector]`; hub pages exist at `/products` and `/sectors`; `/products/wider-seafood-range` is a static page (takes precedence over `[category]`) describing the partner-sourced shellfish/whole-fish/fillets lines from `WIDER_RANGE` in `products.js` — deliberately format-level only, no species claims, until the business fixes the range. `app/sitemap.js` and `app/robots.js` are generated from the data files — never hand-edit a sitemap. `app/admin/layout.jsx` sets `robots: noindex`.
- **`/for-suppliers`** (`app/for-suppliers/page.jsx`) — supplier-facing profile of Indo Aquatic for producers and packers in other countries (director's brief, Dec 2026). It is about IAL only — markets, buyer network, range, traceability, standards, how to become a supply partner — and deliberately shows nothing about the group's factories. **Built to be looked at, not read** (owner feedback, 24 Dec 2026: the first, text-led version had "too much information"): keep every item to a line or two. Its centrepiece is the interactive supply map (`src/components/suppliers/SupplyMap.jsx`, data in `src/data/supplyMap.js`, dotted base map `public/images/world-dots.svg` generated from public-domain Natural Earth data by `frontend/scripts/gen-world-dots.mjs` — pin positions are projected coordinates, so regenerate both together); `FitCheck.jsx` and `SupplierSteps.jsx` are the other two client components. Buyers sit under a market on the map only where the company profile places them there. **Unlisted on purpose**: no nav or footer link, not in the sitemap, `robots: noindex`; shared by direct link. It has no scroll-reveal animations, so nothing is invisible in print; the `@media print` block in `src/index.css` hides the site chrome and the `print:` classes lay it out as a five-page A4 document (cover, network, range, standards, contact). The PDF version is made by printing this page (copies are kept in the git-ignored `private/supplier-profile/`).
- **Static data layer** — content lives in `src/data/`:
  - `products.js` — `productCategories` (3 categories, 15 variants; slugs `frozen-raw-shrimp`, `cooked-shrimp`, `ready-to-cook`), `COUNT_SIZES`, `IMG`, `getCategoryBySlug()`, `getVariantBySlug()`. The ready-to-cook category holds the real 8-SKU value-added catalogue (counts, piece weights, coating %, par-fried) supplied by the team in Sep 2026 — five of those SKUs have real product photos in `public/images/` (scorpion, noodleWrapped, popcorn, breadedButterfly, torpedo).
  - `sectors.js` — `sectors` (4) and `SECTOR_IMG`.
  - `nav.js` — single source for Navbar + Footer links.
  - `certifications.js` — single source for certification names/status, rendered on the homepage strip, About grid, and Sustainability roadmap. Update status here only. `detail` holds issue/grade/auditor/expiry from the Dec 2026 company profile (update the "valid to" dates on renewal) — never certificate, facility or approval numbers.
  - `company.js` — content from the Dec 2026 Company Profile: headline stats, the three-generations story, facilities and packaging galleries (`PROFILE_IMGS`), BAP farm traceability, buyers, why-partner points, the four-step "how we work" process, and the CSR record. Rendered by `StatsBand`, `BuyersSection`, `HowWeWork` and the Home / About / Sustainability / Contact pages. Edit profile-derived copy here, not in the pages.
  - `images.js` — brand imagery. **All images are self-hosted in `frontend/public/images/`**. `facility/`, `farm/`, `product/`, `csr/` and `buyers/` are real photos and logos cropped from the Dec 2026 company profile; the logistics shots (container ship, UK cold store, delivery) are still stock placeholders — see the `// Replace with:` comments.
- **Forms** — client components in `src/components/pages/` POST via `postEnquiry()` in `src/lib/api.js` (75s AbortController timeout for Render cold starts, friendly 422/429 messages). Every form has a honeypot `website` field and a required GDPR `consent` checkbox, and sends `source_page`.

### Styling
- **Tailwind CSS** with a custom brand token palette defined in `tailwind.config.js` and mirrored as CSS vars in `src/index.css`:

| Token | Hex | Usage |
|---|---|---|
| `frost-900` | `#0C2340` | Hero backgrounds, section headers — deep navy (was slate `#1E293B` until Dec 2026) |
| `frost-700` | `#475569` | Hover states, secondary text |
| `frost-500` | `#94A3B8` | Muted text, dividers |
| `neon-500` | `#F97316` | Accent text/icons on DARK backgrounds only |
| `neon-600` | `#EA580C` | Decorative only |
| `neon-700` | `#C2410C` | Button fills, accent text on light backgrounds (WCAG AA with white) |
| `neon-800` | `#9A3412` | Hover on neon-700 buttons |
| `ice-100` | `#F1F5F9` | Default page background |
| `ice-300` | `#E2E8F0` | Card backgrounds, borders |
| `ink-900` | `#0F172A` | Primary text |

- **Contrast rule**: `neon-500` fails WCAG AA against white/ice — use `text-neon-700`/`bg-neon-700` on light backgrounds and for all filled buttons; `neon-500` is acceptable for accent text on `frost-900`. The shared `SectionLabel` component (`src/components/SectionLabel.jsx`) takes a `dark` prop for this.
- **Certifications render as text cards** (`src/components/CertCard.jsx`: standard, grade, auditor, expiry) on Home and About — the round seal PNGs in `public/images/certs/` were our own drawings, not the schemes' marks, and are no longer rendered.
- **Home page order** (Dec 2026): hero (3 slides, two with real photos) → buyer logo strip → promise + stats → Who We Are → Certifications → Products → contact fold → Why → Supply Chain. The About page has in-page jump links and its photo galleries are swipe rows on phones (`.swipe-row` in `index.css`).
- **Dark theme pattern** — sub-page headers use `bg-frost-900` with `bg-white/5 border-white/10` glass cards. Homepage uses `bg-ice-100` shell with `bg-frost-900` hero/CTA sections. CTA bands are `bg-neon-700`.
- **Fonts** — Fraunces (`font-fraunces`) for H1–H3, Inter (`font-inter`/`font-sans`) for body/nav, JetBrains Mono (`font-mono`) for spec tables. Loaded via `next/font`.
- Shadcn/ui components are in `src/components/ui/` (Radix primitives, mostly unused scaffolding).
- Accessibility: a skip link and global `:focus-visible` styles live in `src/index.css`; the mobile menu is a `role="dialog"` with Escape handling; decorative images get `alt=""`.

### Backend (`backend/server.py`)
- FastAPI, all routes under `/api`. MongoDB via Motor with 5s server-selection timeout; indexes created at startup (lifespan).
- Public endpoints: `POST /api/enquiries/{contact|sample-request|document-request}` (Pydantic-validated, required `consent`, honeypot short-circuit, per-IP in-memory rate limiting 5/min), `GET /api/health` (pings Mongo).
- Admin endpoints: `POST /api/admin/{login|logout}`, `GET /api/admin/me`, `GET/PATCH /api/admin/enquiries[...]` (paginated, `page_size` capped at 100). Deleting enquiries (`DELETE /api/admin/enquiries/{id}`, bulk `POST /api/admin/enquiries/delete`) is permanent and owner-only.
- **Prospects (sales pipeline)**: `prospect_companies` and `prospect_contacts` collections behind `/api/admin/prospects[...]` and `/api/admin/prospect-contacts[...]`, shown at `/admin/prospects` and `/admin/contacts`. Research is loaded by uploading a JSON bundle at `/admin/prospects/import` (`POST /api/admin/prospects/import`). The import overwrites only research fields; pipeline fields (stage, priority, notes, next action, activity, a contact's found email/phone/notes) are set on insert and never touched by later imports — keep it that way. The bundle and all prospect research live in the git-ignored `leads/` folder because they contain personal data — never commit them. Auth = bcrypt-checked login issuing a 24h HS256 JWT in a Secure/HttpOnly/SameSite=None cookie.
- **Team access**: `ADMIN_USERNAME`/`ADMIN_PASSWORD_HASH` (env) is the **owner**, the only account that can manage access (`/admin/access`, `GET/POST/DELETE /api/admin/users[...]`, guarded by `require_owner`). Everyone else is a **member** in the `admin_users` collection: the owner adds an email, and the person either gets an invite email or simply enters their email at `/admin/login` (`POST /api/admin/login/start` emails them a one-time link to `/admin/setup#token=…`). Only sha256 hashes of setup tokens are stored; tokens live in the URL fragment so they never hit server logs. Member sessions are re-checked against the DB on every request (`session_version`), so removing someone or resetting their password signs them out immediately. Members can do everything else in the admin panel.
- Enquiry notification email is sent via Resend as a FastAPI `BackgroundTask` with `html.escape`d fields; a startup warning logs if Resend env vars are missing.
- **No `source_ip` is stored** (GDPR) — X-Forwarded-For is used for rate-limit bucketing only.
- CORS falls back to the known site origins (never `*`) when `CORS_ORIGINS` is unset.
- Tests in `backend/tests/` mock the Mongo collection (`conftest.py`) — keep new endpoint tests in that style.

### Environment variables
- `backend/.env` — `MONGO_URL`, `DB_NAME`, `CORS_ORIGINS`, `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `ADMIN_NOTIFICATION_EMAIL` (see `.env.example`; production values live in the Render dashboard).
- Frontend needs no env vars in production (the `/api` rewrite has a hardcoded Render fallback); `NEXT_PUBLIC_API_URL` optionally overrides the backend origin.

### Content caveats
- Certification claims render from `src/data/certifications.js`. EU approval is currently marked held there per team instruction (Sep 2026 follow-up, kept by the owner on 24 Dec 2026) although the Company Profile does not list it — do not add detail to that claim.
- Two sections in `app/sustainability/page.jsx` carry `NEEDS REVIEW` comments awaiting director sign-off — do not extend those claims.
- No public phone number is published (the previous one was a fictitious Ofcom drama number); contact is email-only until a real number is supplied.
- **Never name the parent/group company (SS Agro Products), the group's processing company, or the family, and never publish the Indian plant's postal address or any certificate / facility / approval number** anywhere public-facing (business decision, Sep 2026; reaffirmed by the owner on 24 Dec 2026 as "for now" when the Company Profile, which does name them, was loaded into the site). Say "our family's group" / "our group". Those details are stored in the git-ignored `private/company-profile/` (`PROFILE.md` transcript, the source PDF, all cropped photos) — never commit or deploy that folder; if the owner lifts the rule, publish from there. Village-level provenance ("North Rajupalem, Kodavaluru, Nellore, Andhra Pradesh" — `PLANT_LOCATION` in `company.js`) is allowed.
- **Owner decisions on the Company Profile (24 Dec 2026):** buyer names and logos are shown (`BUYERS` in `company.js`); ISO 22000, FSSC 22000, ASC and EU Approved stay listed as held even though the profile lists only seven certifications; sizes from the profile stay off product pages (Sep 2026 rule). Two CSR photos showing schoolchildren close-up and one of blood donors were left off the site (kept in `private/`).
