# Halden Studio

**Halden Studio** is a Website-as-a-Service (WaaS) platform built to deliver, manage, and scale high-converting websites for local service businesses—starting with **US landscaping businesses** and expanding into adjacent local service verticals.

> **Project Status:** **Phase 1 + Internal Website Creation Dashboard (`apps/portal`) Complete** — Multi-client isolation, single-page/multi-page static exports, WhatsApp-first Phase 1 lead handling, private admin portal, and CI/CD are implemented.  
> Phase 2 (self-service client accounts, analytics, and additional verticals) has not started.

---

## Business & Product Vision

- **Reusable Core Framework (`packages/core`):** Shared design tokens, `ThemeProvider`, layout/UI primitives, and Tailwind CSS v4 bridge maintained in one place.
- **Industry-Specific Modules (`packages/industries`):** Domain-tailored page sections, service catalogs, seasonal messaging, and conversion patterns (`us-landscaping`).
- **Isolated Client Configurations & Assets (`clients/<client-id>/`):** Declarative, Zod-validated per-client `client.config.json`, documentation, and per-client static assets under `clients/<client-id>/public/`.
- **One-Client-Per-Build Architecture (`apps/site-engine` + `functions/`):** Static exports (`output: 'export'`) built per client via explicit `HALDEN_CLIENT_ID`, outputting isolated artifacts to `dist/clients/<client-id>/` (and `apps/site-engine/out/`), paired with Cloudflare Pages Functions (`/api/leads`) and Turnstile.

---

## Technology Stack

- **Runtime:** Node.js (`>=22.0.0`)
- **Language:** TypeScript (`~5.7.3`)
- **UI & Framework:** React 19, Next.js 15 App Router (`output: 'export'`), Tailwind CSS v4
- **Monorepo:** `pnpm` workspaces (`pnpm@9.15.4`)
- **Schema Validation:** Zod (`packages/config-schema` + `packages/industries`)
- **CI/CD & Hosting:** GitHub Actions + Cloudflare Pages + Cloudflare Pages Functions + Cloudflare Turnstile

See [`docs/DECISIONS.md`](./docs/DECISIONS.md) for confirmed (`CD-*`, `PD-01`, `PD-04`) and pending (`PD-03`, `PD-05`, `PD-06`) architectural decisions.

---

## Project Structure

```text
halden-studio/
├── .github/workflows/
│   ├── ci.yml                      # Automated PR & main branch validation, tests, and isolated builds
│   └── deploy-client.yml           # Manual workflow_dispatch deploy for one client via GitHub Secrets
├── apps/
│   ├── portal/                     # Private Halden Studio internal website creation & deployment dashboard
│   │   ├── src/app/api/admin/      # Authenticated admin APIs (auth, clients, assets, validate, build, deploy)
│   │   ├── src/app/preview/        # Private Desktop (1440px) & Mobile (390px) live preview
│   │   ├── src/lib/                # PBKDF2/HMAC auth, Local/R2+KV storage adapters, build & deploy gates
│   │   └── wrangler.toml           # Cloudflare KV + R2 bindings configuration
│   └── site-engine/                # Shared configuration-driven Next.js static site engine
│       ├── functions/api/leads.ts  # Canonical Cloudflare Pages Function (POST /api/leads)
│       ├── public/_headers         # Shared Cloudflare Pages caching & security headers
│       ├── scripts/                # Cross-platform client asset staging, build, and dev launchers
│       ├── src/                    # App Router [[...slug]] pages, shell, SEO/config loaders, tests
│       └── wrangler.toml           # Wrangler Pages configuration
├── packages/
│   ├── shared-types/               # Layer 1/3 shared TypeScript contracts
│   ├── config-schema/              # Layer 1/3 Zod schemas & validation helpers
│   ├── core/                       # Layer 1 design tokens, ThemeProvider, UI primitives
│   └── industries/                 # Layer 2 vertical modules (us-landscaping)
├── clients/
│   └── oakridge-outdoor/           # Reference US landscaping client (config, README, public/ assets)
├── tests/fixtures/clients/
│   └── cedar-creek-fixture/        # Non-production test fixture for multi-client isolation tests
├── dist/clients/<client-id>/       # Gitignored isolated static build output per client
├── functions/api/leads.ts          # Root Pages Functions entry re-exporting site-engine handler
├── scripts/                        # Cross-platform workspace, validation, and multi-client CLI scripts
└── docs/                           # Architecture, roadmap, decisions, status, and development log
```

---

## Adding a New Client

1. **Create a client directory** using a lowercase slug:
   ```text
   clients/<client-id>/
   ├── client.config.json
   ├── README.md
   └── public/
       └── images/<client-id>/     # Client-exclusive logos, hero, service, gallery, and OG images
   ```
2. **Required `client.config.json` structure:**
   - `schemaVersion`: `"1.0"`
   - `business`: `id` (must match directory slug), `legalName`, `displayName`, `industry` (`"us-landscaping"`), `description`, optional `tagline`, `establishedYear`, `licenseNumber`, `logo`
   - `branding`: `colors` (`primary`, `secondary`, `accent`, `background`, `surface`, `text`, `mutedText`), `typography` (`scale`: `"compact" | "standard" | "relaxed"`), `borderRadius`, `colorMode`
   - `contact`: `phone`, `email`, optional `address`, `hours`, `socialLinks`, and backend-only `leadRouting` (`recipientEmail`, optional `ccEmails`, `subjectPrefix`, `webhookUrl` — stripped before client bundles)
   - `services` (`>= 1`), `serviceAreas` (`>= 1`), `testimonials`, `gallery`
   - `seo`: `defaultTitle`, `defaultDescription`, `canonicalBaseUrl`, `robots`, `schemaOrgType`, optional `openGraphImage`
   - `website`: `siteId` (must match directory slug), `primaryDomain` (unique across all clients), `locale`, `navigation`, `sections` (`enabledSections` order), `footer`, `features`
   - `industryConfig`: `us-landscaping` sections (`services`, `serviceAreas`, `trustSignals`, `gallery`, `testimonials`, `conversion`)
3. **Validate the new client:**
   ```bash
   npm run clients:validate
   ```

---

## Multi-Client Validation, Builds & Output Isolation

All root scripts use cross-platform Node wrappers (`scripts/*.mjs`) and work on Linux, macOS, GitHub Actions, and Windows PowerShell.

### 1. Discover & Validate Clients
- **List clients:** `npm run clients:list`
- **Validate all production clients** (schema, industry match, directory/`business.id`/`website.siteId` consistency, duplicate IDs/domains, and referenced local image files):
  ```bash
  npm run clients:validate
  ```
- **Validate a single client:**
  ```bash
  npm run client:validate -- oakridge-outdoor
  ```

### 2. Build an Individual Client
Production builds **strictly require** explicit client selection and fail safely if `HALDEN_CLIENT_ID` is omitted or invalid.

- **Linux / macOS (bash/zsh):**
  ```bash
  HALDEN_CLIENT_ID=oakridge-outdoor npm run build
  # or:
  npm run build:client -- oakridge-outdoor
  ```
- **Windows PowerShell:**
  ```powershell
  $env:HALDEN_CLIENT_ID = "oakridge-outdoor"
  npm run build
  # or without setting env var persistently:
  npm run build:client -- oakridge-outdoor
  ```

### 3. Build All Clients Sequentially
```bash
npm run build:clients
```
Builds shared workspace packages once, validates all clients under `clients/`, and builds each client sequentially into `dist/clients/<client-id>/`.

### 4. How Output Isolation Works
1. Before every client build, `apps/site-engine/.next` and `apps/site-engine/out` are deleted, and any previously staged client assets under `apps/site-engine/public/` are removed (while preserving shared `_headers`).
2. Only `clients/<client-id>/public/` is staged into `apps/site-engine/public/` for that build, then cleaned in a `finally` block.
3. The static export is audited for zero leaked `leadRouting` emails, secret keys, or runtime `node:fs` calls, and written to its isolated directory `dist/clients/<client-id>/` (with `apps/site-engine/out/` holding only the active single build for Cloudflare Pages Git deploys).

### 5. Local Quality Checks & Preview
```bash
npm run validate:workspaces
npm run lint
npm run typecheck
npm test
npm run functions:verify
```
Start the private **Halden Studio Website Creation Dashboard** on port `3000`:
```bash
npm run dev
```
Preview a single client site directly via `@halden-studio/site-engine`:
- **bash/zsh:** `HALDEN_CLIENT_ID=oakridge-outdoor npm run dev:site`
- **Windows PowerShell:** `$env:HALDEN_CLIENT_ID = "oakridge-outdoor"; npm run dev:site`

---

## CI/CD & Cloudflare Pages Deployment

### GitHub Actions CI (`.github/workflows/ci.yml`)
Runs automatically on every **pull request to `main`** and **push to `main`**:
1. Installs exact dependencies via `pnpm install --frozen-lockfile`.
2. Runs `npm run validate:workspaces`, `npm run lint`, `npm run typecheck`, and `npm test`.
3. Lists and validates all production client configs (`clients/`) and the non-production fixture (`tests/fixtures/clients/`).
4. Builds `oakridge-outdoor` and `cedar-creek-fixture` independently and verifies zero cross-client HTML, asset, SEO, or secret leakage between `dist/clients/oakridge-outdoor/` and `dist/clients/cedar-creek-fixture/`.

### Deploying Individual Clients to Cloudflare Pages
- **Option A — Cloudflare Pages Git Integration (Per-Client Project):**
  - **Root directory:** `/` *(leave blank / repository root so `packages/`, `clients/`, and `/functions/` are all available)*
  - **Production branch:** `main`
  - **Build command:** `COREPACK_ENABLE_DOWNLOAD_PROMPT=0 corepack pnpm install --frozen-lockfile && npm run build`
  - **Build output directory:** `dist/clients/<client-id>` *(for Oakridge Outdoor: `dist/clients/oakridge-outdoor`)*
  - **Build environment variables:** `HALDEN_CLIENT_ID=<client-id>` *(required — `CF_PAGES=1` fails fast if omitted; e.g. `oakridge-outdoor`)*, optional `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
  - **Functions directory:** `/functions` *(auto-detected from repository root: `/functions/api/leads.ts`)*
  - **Node.js version:** `22` *(auto-pinned via root `.node-version` and `.nvmrc`)*
- **Option B — Wrangler CLI (Deploy Isolated Artifact):**
  - **bash/zsh:**
    ```bash
    HALDEN_CLIENT_ID=oakridge-outdoor npm run build
    npm run functions:verify
    npx wrangler pages deploy dist/clients/oakridge-outdoor --project-name oakridge-outdoor
    ```
  - **Windows PowerShell:**
    ```powershell
    $env:HALDEN_CLIENT_ID = "oakridge-outdoor"
    npm run build
    npm run functions:verify
    npx wrangler pages deploy dist/clients/oakridge-outdoor --project-name oakridge-outdoor
    ```
- **Option C — Manual GitHub Actions (`deploy-client.yml`):**
  - Configure repository secrets in **GitHub Settings → Secrets and variables → Actions**:
    - `CLOUDFLARE_ACCOUNT_ID`
    - `CLOUDFLARE_API_TOKEN` (Cloudflare Pages Write permission)
  - Trigger **Actions → Manual Client Deploy to Cloudflare Pages (`workflow_dispatch`)** with `client_id` and `cloudflare_project_name`. Automatic pushes/PRs never deploy to production.

### Per-Client Cloudflare Pages Runtime Environment Variables
Configure in each client's Cloudflare Pages project (**Settings → Environment variables**):
- `HALDEN_LEAD_RECIPIENT_EMAIL` *(required by `/api/leads`)*
- `HALDEN_LEAD_CC_EMAILS`, `HALDEN_LEAD_SUBJECT_PREFIX`, `HALDEN_LEAD_WEBHOOK_URL` *(optional)*
- `TURNSTILE_SECRET_KEY` *(server-side secret only; never prefix with `NEXT_PUBLIC_`)*

---

## Current Phase 1 Technical Limitations

- **Static Export (`PD-01`):** Public client sites (`apps/site-engine`) remain 100% static exports (`output: 'export'`); dynamic form routing runs via WhatsApp links (`wa.me`) or Cloudflare Pages Functions (`functions/api/leads.ts`).
- **Transactional Email Provider (`PD-04` `[OPEN]`):** New clients onboarded in `apps/portal` default to `whatsapp` lead handling (no email API key required); automated email delivery via `functions/api/leads.ts` still uses a provider-independent `LeadEmailAdapter` seam until an email vendor is selected.
- **No Self-Service Client Login (Phase 2):** `apps/portal` is strictly for private internal Halden Studio administrator use; multi-tenant self-service client accounts belong to Phase 2.
