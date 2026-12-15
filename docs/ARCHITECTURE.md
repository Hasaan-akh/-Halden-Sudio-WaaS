# Halden Studio — Architecture

> **Status:** **Phase 1 Complete (Blocks 1–8)** — Core Framework, US Landscaping Module, Site Engine, Reference Client (`oakridge-outdoor`), Cloudflare Pages readiness, Multi-Client Isolation, and CI/CD are implemented.  
> See [`DECISIONS.md`](./DECISIONS.md) for the live register of confirmed vs. pending decisions.

---

## 1. Architectural Goals

Halden Studio is a **configuration-driven Website-as-a-Service (WaaS)** platform designed to support:

1. A **reusable core framework** shared across all client sites.
2. **Industry-specific modules** tailored to local service verticals (starting with `us-landscaping`).
3. **Independent, isolated client configurations & assets** (`clients/<client-id>/`) validated at build time with Zod.
4. **One-client-per-build static deployments** so each client builds into its own standalone static export (`dist/clients/<client-id>/` and `apps/site-engine/out/`) without cross-client leakage or coupled release cycles.
5. A **future database-backed client portal (Phase 2)** for customization, content management, and analytics.

---

## 2. Three-Layer Conceptual Model

```text
+-----------------------------------------------------------------------+
| Layer 3: Client Configuration & Assets                                |
| clients/<client-id>/client.config.json + clients/<client-id>/public/  |
| Per-client branding, service areas, offerings, testimonials, domains  |
+-----------------------------------------------------------------------+
                                   |
                   build-time HALDEN_CLIENT_ID + Zod
                   + isolated per-client asset staging
                                   v
+-----------------------------------------------------------------------+
| Layer 2: Industry Modules                                             |
| packages/industries                                                   |
| Vertical-specific sections, service schemas, SEO templates, defaults  |
| (Phase 1: US Landscaping | Phase 2: Additional local service trades)  |
+-----------------------------------------------------------------------+
                                   |
                         built on shared APIs
                                   v
+-----------------------------------------------------------------------+
| Layer 1: Core Framework                                               |
| packages/shared-types, packages/config-schema, packages/core,         |
| apps/site-engine (Website Shell, SEO, Static Export, Lead Capture)    |
+-----------------------------------------------------------------------+
```

### Layer 1: Core Framework
- Base TypeScript contracts (`@halden-studio/shared-types`) and Zod schemas (`@halden-studio/config-schema`).
- Shared design tokens, Tailwind CSS v4 `@theme inline` bridge, `ThemeProvider`, and UI primitives (`Button`, `Container`, `Section`, `Heading`, `Link`) in `@halden-studio/core`.
- Shared website shell (`SiteShell`, `SiteHeader`, `MobileNavigation`, `SiteFooter`, `SectionWrapper`, `SectionRenderer`), config-driven SEO (`Metadata`, `sitemap.xml`, `robots.txt`, JSON-LD `LocalBusiness`), and lead-capture payload helpers in `apps/site-engine`.
- **Strict Isolation Guarantees:**
  - Zero industry assumptions in `packages/core`, `packages/config-schema`, and `packages/shared-types`.
  - Zero client-specific data in shared code.
  - Backend-only `contact.leadRouting` is stripped before crossing Server-to-Client component boundaries.

### Layer 2: Industry Modules
- Extend Core Framework Zod schemas (`createIndustryClientConfigSchema`) inside `packages/industries` (`us-landscaping`).
- Provide reusable, client-agnostic vertical section components and default content/SEO helpers.

### Layer 3: Multi-Client Configuration & Artifact Isolation
- Every production client lives in `clients/<client-id>/` with `client.config.json`, `README.md`, and optional `public/` assets (`clients/<client-id>/public/images/...`).
- Non-production test fixtures live separately under `tests/fixtures/clients/` so fake configurations never enter production client lists (`clients/`).
- `apps/site-engine/src/lib/client-config.ts` performs path-confined loading (`path.resolve` + trailing `path.sep` check), enforces `directory === business.id === website.siteId`, and rejects missing/empty/unknown `HALDEN_CLIENT_ID`, duplicate IDs, duplicate primary domains, and industry mismatches.
- `apps/site-engine/scripts/build-site.mjs` strictly requires explicit `HALDEN_CLIENT_ID` (never silently selecting a default client), cleans `.next/` and `out/`, stages only `clients/<id>/public/`, compiles `next build` (`output: 'export'`), audits exported HTML/JS for zero leaked `leadRouting`/secrets/`node:fs`, copies the output to `dist/clients/<id>/`, and removes staged assets in a `finally` block.

---

## 3. Monorepo Structure

```text
.github/workflows/
  ci.yml                         # PR & main CI (install, lint, typecheck, test, client validation, isolation builds)
  deploy-client.yml              # Manual workflow_dispatch deploy for one client via GitHub Secrets
apps/
  portal/                        # Private Halden Studio internal website creation dashboard (Next.js 15)
    src/app/api/admin/           # Authenticated admin APIs (auth claim/login, clients, assets, validate, build, deploy)
    src/app/api/assets/          # Authenticated tenant-isolated asset proxy
    src/app/preview/             # Private Desktop (1440px) & Mobile (390px) multi-page client preview
    src/lib/storage.ts           # PortalStorageAdapter (LocalWorkspace + Cloudflare R2/KV)
    wrangler.toml                # R2 bucket + KV namespace bindings template
  site-engine/                   # Shared Next.js 15 static-export website engine (`[[...slug]]/page.tsx`)
    functions/api/leads.ts       # Canonical Cloudflare Pages Function (POST /api/leads)
    public/_headers              # Shared Cloudflare Pages caching & security headers
    scripts/                     # Cross-platform client-assets, build-site, and dev-site scripts
    wrangler.toml                # Wrangler Pages config
packages/
  core/                          # Layer 1: Design tokens, ThemeProvider, UI primitives
  industries/                    # Layer 2: Industry modules (us-landscaping + guided config generator)
  config-schema/                 # Layer 1/3 contract: Zod schemas & config validator
  shared-types/                  # Shared TypeScript interfaces across apps and packages
clients/
  oakridge-outdoor/              # Reference US landscaping client configuration & assets (single-page)
tests/fixtures/clients/
  cedar-creek-fixture/           # Non-production test fixture for multi-client isolation & build testing
functions/
  api/leads.ts                   # Root Cloudflare Pages Functions entry re-exporting site-engine handler
scripts/                         # Cross-platform workspace, validation, build, and multi-client CLI tools
```

---

## 4. Phase One vs. Phase Two Distinction

### Phase One: Configuration-Driven WaaS + Internal Creation Portal (Complete)
- **Public Websites (`apps/site-engine`):** Declarative Zod-validated JSON configs (`clients/<id>/client.config.json`) compiled into isolated single-page or multi-page static exports (`dist/clients/<client-id>/` and `apps/site-engine/out/`) via `HALDEN_CLIENT_ID` (`PD-01`).
- **Internal Creation Portal (`apps/portal`):** Private admin-only dashboard protected by Web-Crypto PBKDF2-SHA256 / HMAC-SHA256 auth + atomic first-run claim + same-origin CSRF checks, supporting guided onboarding, config generation (`packages/industries`), tenant-isolated image uploads (`<clientId>/<category>/...`), Desktop/Mobile preview, billing/package tracking (`starter | growth | pro`), static build verification, and explicit-approval Cloudflare Pages deployment (`CD-09`).
- **Lead Handling:** Defaults newly generated clients to WhatsApp (`https://wa.me/...` with manual customer send and optional email), while continuing to support **Cloudflare Pages Functions** (`/functions/api/leads.ts`) + Turnstile + webhook + `LeadEmailAdapter` (`PD-04`).

### Phase Two: Self-Service Client Portal, Multi-User Accounts & Additional Verticals (Planned)
- Multi-tenant client login, analytics, and additional local service industry verticals (`PD-06` `[PROPOSED]`).

---

## 5. Pending Architectural Decisions

See [`DECISIONS.md`](./DECISIONS.md) for details:
- `PD-04` sub-decision `[OPEN]`: Specific transactional email API provider (Resend, Postmark, SendGrid, etc.) for automated email delivery.
- `PD-03` `[PROPOSED]`: Monorepo task runner (`pnpm` workspaces only vs. Turborepo).
- `PD-05` `[PROPOSED]`: Custom domain & Cloudflare Pages provisioning automation workflow.
- `PD-06` `[PROPOSED]`: Phase 2 self-service client auth, database, and analytics stack.
