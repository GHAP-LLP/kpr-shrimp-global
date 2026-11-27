# Infrastructure & Deployment

Living document — current state, not a log. See `CHANGELOG.md` for history.

## Frontend — Vercel

- **Live URL:** `https://iaquatic.com` (www and `frontend-mu-nine-84.vercel.app` redirect to it).
- Vercel project name: `frontend`, account: `prashanthketha-9745s-projects`.
- **Deploys are manual from the CLI — pushing to GitHub does not deploy.** Deploy from the `frontend/` folder (it holds the Next.js app and `frontend/vercel.json`), never from the repo root: a root deploy uses the root `vercel.json` and produced an empty build that took the whole site down (18 Nov 2026).
- Safe procedure: `cd frontend && npx vercel deploy` (preview), check it with `npx vercel curl <preview-url>/` and a couple of pages, then `npx vercel promote <url>`. Promoting a preview starts a new production build; if production domains are paused (they pause after any rollback), promote that production deployment too.
- To undo a bad release: `npx vercel rollback <previous-deployment-url>`.
- `frontend/.vercelignore` keeps `node_modules`, `.next` and env files out of the upload.
- **Do not set `NEXT_PUBLIC_API_URL` in Vercel production.** The browser must call the same-origin `/api/*` rewrite. With that variable set, the site called Render directly, Render's CORS list didn't include iaquatic.com, and both the contact form and admin login failed ("Failed to fetch"). Removed 18 Nov 2026.

## Backend — Render

- Service `kpr-shrimp-backend` (Python, root `backend/`) is live at `https://kpr-shrimp-backend.onrender.com`; `render.yaml` describes it.
- **Pushes to GitHub do not currently trigger a Render deploy** (as of 18 Nov 2026), despite `autoDeploy: true` — check the service's connected repository/branch in the Render dashboard, or deploy with Manual Deploy → "Deploy latest commit".
- Secrets (`MONGO_URL`, `CORS_ORIGINS`, `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, Resend keys) are set in the Render dashboard only. To reset the admin password, put a new bcrypt hash in `ADMIN_PASSWORD_HASH`.
- **Admin team access:** the `ADMIN_USERNAME` account is the owner and manages who else can sign in at `/admin/access`. Team members set their own passwords via emailed links, which need Resend configured (`RESEND_API_KEY`, and a `RESEND_FROM_EMAIL` on a domain verified in Resend). If email isn't working, the Access page shows each person's link to copy and send manually. `FRONTEND_BASE_URL` (default `https://iaquatic.com`) sets the domain used in those links.

## Database
- MongoDB — no instance provisioned yet (e.g. Atlas). Needed before backend can run for real.

## Env vars reference

| Var | Where | Status |
|---|---|---|
| `MONGO_URL` | `backend/.env` | not set live |
| `DB_NAME` | `backend/.env` | `kpr_shrimp` (from render.yaml) |
| `CORS_ORIGINS` | `backend/.env` | not set live |

## CLI access notes
- Vercel CLI (`npx vercel`) authenticated via `vercel login` (device flow) on 2026-08-26.
- No Render CLI/token configured yet, so backend deploys need the Render dashboard.
