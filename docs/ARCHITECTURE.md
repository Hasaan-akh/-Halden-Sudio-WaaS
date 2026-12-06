# Halden Studio — Architecture

> **Status:** Conceptual Architecture (Phase 1 & Phase 2 defined; technical choices marked `[PROPOSED]` are not yet finalized).  
> See [`DECISIONS.md`](./DECISIONS.md) for the live register of confirmed vs. pending decisions.

---

## 1. Architectural Goals

Halden Studio is a **configuration-driven Website-as-a-Service (WaaS)** platform. The architecture is designed to support:

1. A **reusable core framework** shared across all client sites.
2. **Industry-specific modules** tailored to local service verticals (starting with US landscaping).
3. **Independent client configurations** validated at build and runtime with Zod.
4. **Independent client website deployments** so each client site can be built, previewed, and deployed separately.
5. A **future database-backed client portal (Phase 2)** for customization, content management, and analytics.

---

## 2. Three-Layer Conceptual Model

```text
+-----------------------------------------------------------------------+
| Layer 3: Client Configuration                                         |
| Per-client branding, service areas, offerings, testimonials, domains  |
+-----------------------------------------------------------------------+
                                   |
                          validated via Zod
                                   v
+-----------------------------------------------------------------------+
| Layer 2: Industry Modules                                             |
| Vertical-specific sections, service schemas, SEO templates, copy      |
| (Phase 1: US Landscaping | Phase 2: Additional local service trades)  |
+-----------------------------------------------------------------------+
                                   |
                         built on shared APIs
                                   v
+-----------------------------------------------------------------------+
| Layer 1: Core Framework                                               |
| Layouts, UI primitives, Zod config loader, SEO/metadata, lead capture |
+-----------------------------------------------------------------------+
```

### Layer 1: Core Framework
Responsibilities:
- Base TypeScript/Zod schemas shared by all sites (brand identity, navigation, contact details, legal pages, SEO metadata).
- Shared React/Next.js + Tailwind CSS layout primitives, responsive navigation, footer, and accessible UI components.
- Core SEO utilities (OpenGraph, canonical URLs, `sitemap.xml`, `robots.txt`, JSON-LD `LocalBusiness` base helpers).
- Core lead-capture and form validation abstractions.
- Theme token resolution (mapping client brand colors/typography onto Tailwind tokens safely).

Constraints:
- Must contain **zero industry-specific assumptions** (e.g., no hardcoded landscaping terminology).
- Must contain **zero client-specific data**.

### Layer 2: Industry Modules
Responsibilities:
- Extend Core Framework Zod schemas with industry-specific fields (e.g., for **US Landscaping**: lawn care vs. hardscaping categories, seasonal services, before/after project galleries, service-area zip/county coverage, estimate request fields).
- Provide vertical-specific page section components and default content/SEO templates.
- Allow future local service modules (e.g., HVAC, plumbing, roofing, tree service) to plug into the Core Framework using a consistent module contract.

Constraints:
- Must remain **client-agnostic**. Any copy or media defaults must be generic to the vertical and cleanly overridable by Client Configuration.

### Layer 3: Client Configuration
Responsibilities:
- Define a single client's complete website specification in a declarative, Zod-validated structure (business name, domains, colors, logos, geographic target cities/states, enabled industry sections, service list, reviews, and lead routing target).
- Enable **independent client deployments**: selecting a client configuration produces a standalone build/deployment artifact for that client without leaking other clients' assets or coupling release schedules.

---

## 3. Monorepo Structure (Planned)

**Status:** `[PROPOSED]` — Not yet initialized.

```text
packages/
  core/                  # Core Framework (schemas, UI primitives, SEO, theme, form core)
  modules/
    landscaping/         # US Landscaping Industry Module (Phase 1)
clients/
  <client-slug>/         # Independent client configuration + client deployment entrypoint
apps/
  portal/                # [Phase 2] Database-backed Client Portal (CMS, customization, analytics)
```

---

## 4. Phase One vs. Phase Two Distinction

### Phase One: Configuration-Driven WaaS Delivery
Focus: Ship fast, reliable, SEO-ready websites for US landscaping clients using Git-versioned configurations and Cloudflare deployments.

- **Data Source:** Declarative TypeScript/JSON configuration files in the repository, validated with **Zod** (`[PROPOSED]` Git-backed storage in Phase 1).
- **Rendering & Deployment:** `[PROPOSED]` Next.js deployed on **Cloudflare** (either static export via Cloudflare Pages or edge SSR via `@opennextjs/cloudflare` — pending decision).
- **Lead Capture:** `[PROPOSED]` Lightweight serverless endpoint (Cloudflare Pages Functions / Worker) forwarding validated inquiries to email/CRM webhook.
- **No Client Login Portal:** Configurations and updates are managed by Halden Studio in the repository.

### Phase Two: Database-Backed Client Portal, CMS & Analytics
Focus: Scale operations by letting clients log in, manage content, customize approved settings, and inspect site performance.

- **Database Layer:** `[PROPOSED]` Persistent relational database (e.g., Cloudflare D1 or managed PostgreSQL) storing client configurations, editable content blocks, and lead submissions.
- **Client Portal (`apps/portal`):** `[PROPOSED]` Authenticated web application where clients manage business hours, services, project photos, reviews, and limited theme/layout options within Core + Industry guardrails.
- **Content Management:** Hybrid model where structured CMS records override or hydrate Industry Module templates while still passing Zod validation.
- **Analytics:** `[PROPOSED]` Client-facing traffic, conversion, and lead-attribution reporting (e.g., Cloudflare Web Analytics or first-party/privacy-friendly event tracking).
- **Multi-Industry Expansion:** Additional Industry Modules beyond US landscaping.

---

## 5. Unapproved / Proposed Technical Decisions

The following choices are **not yet finalized** and must be confirmed before their corresponding implementation blocks:
- `[PROPOSED]` Exact Next.js Cloudflare deployment strategy (Static Export on Cloudflare Pages vs. `@opennextjs/cloudflare` on Workers).
- `[PROPOSED]` Build architecture for independent client deployments (parameterized shared site app built per client vs. thin per-client Next.js app packages).
- `[PROPOSED]` Whether Turborepo is added on top of `pnpm` workspaces.
- `[PROPOSED]` Phase 1 lead submission transport and spam-protection mechanism (e.g., Cloudflare Turnstile + email/webhook).
- `[PROPOSED]` Phase 2 database engine, ORM, authentication provider, CMS storage, and analytics stack.
- `[PROPOSED]` Handling of the AI Studio runtime environment (which currently uses `npm` and contains minimal Vite/React bootstrap files from initial server startup).
