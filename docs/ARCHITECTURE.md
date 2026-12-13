# Halden Studio — Architecture

> **Status:** Phase 1 Core Framework, US Landscaping Module, Site Engine, Reference Client (`oakridge-outdoor`), and Cloudflare Pages readiness are implemented.  
> See [`DECISIONS.md`](./DECISIONS.md) for the live register of confirmed vs. pending decisions.

---

## 1. Architectural Goals

Halden Studio is a **configuration-driven Website-as-a-Service (WaaS)** platform. The architecture is designed to support:

1. A **reusable core framework** shared across all client sites.
2. **Industry-specific modules** tailored to local service verticals (starting with US landscaping).
3. **Independent client configurations** validated at build time with Zod.
4. **Independent client website deployments** so each client site builds into its own standalone static export (`apps/site-engine/out/`) without leaking other clients' assets or coupling release cycles.
5. A **future database-backed client portal (Phase 2)** for customization, content management, and analytics.

---

## 2. Three-Layer Conceptual Model

```text
+-----------------------------------------------------------------------+
| Layer 3: Client Configuration                                         |
| clients/<client-id>/client.config.json                                |
| Per-client branding, service areas, offerings, testimonials, domains  |
+-----------------------------------------------------------------------+
                                   |
                   build-time HALDEN_CLIENT_ID + Zod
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
Responsibilities:
- Base TypeScript contracts (`@halden-studio/shared-types`) and Zod schemas (`@halden-studio/config-schema`) for business info, branding, contact/lead routing, services, service areas, testimonials, gallery assets, SEO, and website configuration.
- Shared design tokens, Tailwind CSS v4 `@theme inline` bridge, `ThemeProvider`, and UI primitives (`Button`, `Container`, `Section`, `Heading`, `Link`) in `@halden-studio/core`.
- Shared production website shell (`SiteShell`, `SiteHeader`, `MobileNavigation`, `SiteFooter`, `SectionWrapper`, `SectionRenderer`), config-driven SEO (`Metadata`, `sitemap.xml`, `robots.txt`, JSON-LD `LocalBusiness`), and lead-capture payload helpers in `apps/site-engine`.

Constraints:
- Contains **zero industry-specific assumptions** in `packages/core`, `packages/config-schema`, and `packages/shared-types`.
- Contains **zero client-specific data** in shared components or SEO/form utilities.
- Strips backend-only `contact.leadRouting` targets before crossing Server-to-Client component boundaries so routing secrets and internal emails are never serialized into static HTML or browser JavaScript bundles.

### Layer 2: Industry Modules
Responsibilities:
- Extend Core Framework Zod schemas (`createIndustryClientConfigSchema`) inside `packages/industries` (e.g., `us-landscaping` services, seasonal highlights, service-area radius/hardiness notes, trust signals, before/after gallery spotlights, testimonials, and estimate form options).
- Provide reusable, client-agnostic vertical section components and default content/SEO helpers.

### Layer 3: Client Configuration
Responsibilities:
- Define a single client's complete website specification in `clients/<client-id>/client.config.json`.
- Reference client `clients/oakridge-outdoor/client.config.json` demonstrates a complete `us-landscaping` configuration with clearly marked placeholder contact details and local SVG assets under `apps/site-engine/public/images/oakridge/`.
- `apps/site-engine/src/lib/client-config.ts` resolves `HALDEN_CLIENT_ID` strictly at build time (`next build` with `output: 'export'`), producing standalone static HTML/CSS/JS/assets in `apps/site-engine/out/` with zero runtime filesystem dependencies.

---

## 3. Monorepo Structure

```text
apps/
  site-engine/                   # Shared Next.js 15 static-export website engine
    functions/api/leads.ts       # Canonical Cloudflare Pages Function (POST /api/leads)
    public/                      # Static assets + Cloudflare Pages _headers
    wrangler.toml                # Wrangler Pages config (pages_build_output_dir = "out")
  portal/                        # [Planned - Phase 2] Database-backed Client Portal
packages/
  core/                          # Layer 1: Design tokens, ThemeProvider, UI primitives
  industries/                    # Layer 2: Industry modules (us-landscaping implemented)
  config-schema/                 # Layer 1/3 contract: Zod schemas & config validator
  shared-types/                  # Shared TypeScript interfaces across apps and packages
clients/
  oakridge-outdoor/              # Layer 3: Reference US landscaping client configuration
functions/
  api/leads.ts                   # Root Cloudflare Pages Functions entry re-exporting site-engine handler
```

---

## 4. Phase One vs. Phase Two Distinction

### Phase One: Configuration-Driven WaaS Delivery (Implemented through Block 7)
Focus: Ship fast, reliable, SEO-ready websites for US landscaping clients using Git-versioned configurations and independent Cloudflare Pages deployments.

- **Data Source:** Declarative JSON configuration files (`clients/<id>/client.config.json`), validated at build time with **Zod**.
- **Website Engine:** Shared Next.js 15 `apps/site-engine` configured with `output: 'export'` and `images: { unoptimized: true }` (`PD-01` `[DECIDED]`).
- **Hosting & Static Assets:** Deployed independently per client to **Cloudflare Pages** (`apps/site-engine/out/` + `_headers`).
- **Lead Capture:** **Cloudflare Pages Functions** (`/functions/api/leads.ts` -> `POST /api/leads`) with Zod payload validation, **Cloudflare Turnstile** verification (`TURNSTILE_SECRET_KEY`), webhook delivery (`HALDEN_LEAD_WEBHOOK_URL`), and provider-agnostic support for transactional email (`PD-04` `[DECIDED]`, specific email provider `[OPEN]`).
- **No Client Login Portal:** Configurations and updates are managed in Git; no database or auth system exists in Phase 1.

### Phase Two: Database-Backed Client Portal, CMS & Analytics (Planned — Not Started)
Focus: Scale operations by letting clients log in, manage content, customize approved settings, and inspect site performance (`PD-06` `[PROPOSED]`).

- **Database Layer:** `[PROPOSED]` Persistent relational database (e.g., Cloudflare D1 or managed PostgreSQL).
- **Client Portal (`apps/portal`):** `[PROPOSED]` Authenticated web application for self-serve content management within Core + Industry guardrails.
- **Analytics & Multi-Industry Expansion:** Privacy-friendly analytics and additional local service verticals in `packages/industries`.

---

## 5. Pending Architectural Decisions

See [`DECISIONS.md`](./DECISIONS.md) for complete details:
- `PD-04` sub-decision `[OPEN]`: Specific transactional email API provider (Resend, Postmark, SendGrid, etc.).
- `PD-03` `[PROPOSED]`: Monorepo task runner (`pnpm` workspaces only vs. Turborepo).
- `PD-05` `[PROPOSED]`: Custom domain & Cloudflare Pages provisioning automation workflow.
- `PD-06` `[PROPOSED]`: Phase 2 database, ORM, auth, CMS storage, and analytics stack.
