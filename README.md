# Halden Studio

**Halden Studio** is a Website-as-a-Service (WaaS) platform built to deliver, manage, and scale high-converting websites for local service businesses—starting with **US landscaping businesses** and expanding into adjacent local service verticals.

> **Project Status:** Phase 1 — **Block 7 (Reference Client & Cloudflare Pages Readiness)** complete — awaiting review before Block 8.  
> Phase 2 (`apps/portal`, database, CMS, authentication, and additional verticals) has not started.

---

## Business & Product Vision

Local service businesses need fast, trustworthy, search-optimized websites without the cost and fragility of bespoke one-off builds. Halden Studio treats client websites as a configuration-driven product:

- **Reusable Core Framework (`packages/core`):** Shared design tokens, `ThemeProvider`, layout/UI primitives, and Tailwind CSS v4 bridge maintained in one place.
- **Industry-Specific Modules (`packages/industries`):** Domain-tailored page sections, service catalogs, seasonal messaging, and conversion patterns—beginning with `us-landscaping`.
- **Independent Client Configurations (`clients/`):** Declarative, Zod-validated per-client configurations (branding, service areas, services, testimonials, gallery, SEO, lead routing) decoupled from shared code.
- **Independent Cloudflare Pages Deployments (`apps/site-engine` + `functions/`):** Static exports (`output: 'export'`) built per client via `HALDEN_CLIENT_ID`, paired with Cloudflare Pages Functions and Turnstile for lead capture.

---

## Technology Stack

- **Runtime:** Node.js (`>=22.0.0`)
- **Language:** TypeScript (`~5.7.3`)
- **UI & Framework:** React 19, Next.js 15 App Router (`output: 'export'`), Tailwind CSS v4
- **Monorepo:** `pnpm` workspaces (`pnpm@9.15.4`)
- **Schema Validation:** Zod (`packages/config-schema`)
- **Hosting & Edge Functions:** Cloudflare Pages + Cloudflare Pages Functions + Cloudflare Turnstile

See [`docs/DECISIONS.md`](./docs/DECISIONS.md) for all confirmed (`CD-*`, `PD-01`, `PD-04`) and pending (`PD-03`, `PD-05`, `PD-06`) architectural decisions.

---

## Project Structure

```text
halden-studio/
├── apps/
│   ├── site-engine/                # Shared configuration-driven Next.js static site engine
│   │   ├── functions/api/leads.ts  # Canonical Cloudflare Pages Function (POST /api/leads)
│   │   ├── public/                 # Static client assets & Cloudflare _headers
│   │   ├── src/                    # App Router pages, shell, SEO/config loaders, tests
│   │   └── wrangler.toml           # Wrangler Pages configuration (pages_build_output_dir = "out")
│   └── portal/                     # [Planned - Phase 2] Database-backed client portal
├── packages/
│   ├── shared-types/               # Layer 1/3 shared TypeScript contracts
│   ├── config-schema/              # Layer 1/3 Zod schemas & validation helpers
│   ├── core/                       # Layer 1 design tokens, ThemeProvider, UI primitives
│   └── industries/                 # Layer 2 vertical modules (us-landscaping)
├── clients/
│   └── oakridge-outdoor/           # Reference US landscaping client config (placeholder data)
├── functions/
│   └── api/leads.ts                # Root Pages Functions entry re-exporting site-engine handler
├── scripts/
│   └── verify-workspace.mjs        # Workspace manifest & TypeScript config validator
├── docs/                           # Architecture, roadmap, decisions, status, and dev log
├── .env.example                    # Build-time & Cloudflare Pages runtime env variable template
├── GEMINI.md / AGENTS.md           # Repository governance rules
└── package.json                    # Root pnpm workspace scripts
```

---

## Local Development & Verification

1. **Install dependencies:**
   ```bash
   COREPACK_ENABLE_DOWNLOAD_PROMPT=0 corepack pnpm install
   ```
2. **Build a specific client static export:**
   ```bash
   HALDEN_CLIENT_ID=oakridge-outdoor npm run build
   ```
   The static website is generated in `apps/site-engine/out/`.
3. **Run local quality checks:**
   ```bash
   npm test
   npm run typecheck
   npm run validate:workspaces
   npm run lint
   ```
4. **Run local preview server:**
   ```bash
   HALDEN_CLIENT_ID=oakridge-outdoor npm run dev
   ```

---

## Deploying a Client to Cloudflare Pages

### Option A: Cloudflare Pages Git Integration (Recommended)
Because `apps/site-engine` depends on `packages/*` and `clients/`, configure the Cloudflare Pages project from the monorepo root:

- **Root directory:** `/` *(repository root)*
- **Build command:**
  ```bash
  COREPACK_ENABLE_DOWNLOAD_PROMPT=0 corepack pnpm install --frozen-lockfile && npm run build
  ```
- **Build output directory:** `apps/site-engine/out`
- **Functions directory:** automatically detected at `/functions` (`functions/api/leads.ts`)

### Option B: Wrangler CLI Deployment
From the repository root:

```bash
HALDEN_CLIENT_ID=oakridge-outdoor npm run build
cd apps/site-engine && npx wrangler pages deploy out --project-name oakridge-outdoor
```

### Required Environment Variables & Secrets
Configure per-client variables in Cloudflare Pages **Settings → Environment variables**:

- **Build-time variables:**
  - `HALDEN_CLIENT_ID` *(required, e.g., `oakridge-outdoor`)*
  - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` *(optional public Turnstile site key; safe for client bundle)*
  - `NEXT_PUBLIC_LEAD_ENDPOINT` *(optional; defaults to `/api/leads`)*
- **Cloudflare Pages Functions runtime variables (`functions/api/leads.ts`):**
  - `HALDEN_LEAD_RECIPIENT_EMAIL` *(required for `POST /api/leads` to accept submissions)*
  - `HALDEN_LEAD_CC_EMAILS` *(optional comma-separated list)*
  - `HALDEN_LEAD_SUBJECT_PREFIX` *(optional, defaults to `[Website Lead]`)*
  - `HALDEN_LEAD_WEBHOOK_URL` *(optional JSON webhook target)*
  - `TURNSTILE_SECRET_KEY` *(server-side secret only; never expose with `NEXT_PUBLIC_`)*

> **Remaining Phase 1 Deployment Note:** Per `PD-04`, the specific transactional email provider (Resend, Postmark, SendGrid, etc.) remains undecided (`[OPEN]`), so `functions/api/leads.ts` currently supports Zod validation, Cloudflare Turnstile verification, and optional webhook forwarding (`HALDEN_LEAD_WEBHOOK_URL`) until an email provider is wired.
