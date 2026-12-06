# Halden Studio

**Halden Studio** is a Website-as-a-Service (WaaS) platform built to deliver, manage, and scale high-converting websites for local service businesses—starting with **US landscaping businesses** and expanding into adjacent local service verticals.

> **Project Status:** Development Block 2 (Monorepo Initialization) complete — awaiting review before Block 3.  
> Application source code, Next.js pages, industry modules, and client configs have not been implemented yet.

---

## Business & Product Vision

Local service businesses need fast, trustworthy, search-optimized websites without the cost and fragility of bespoke one-off builds. Halden Studio treats client websites as a configuration-driven product:

- **Reusable Core Framework:** Shared layout primitives, SEO/schema utilities, lead-capture forms, validation, and performance defaults maintained in one place.
- **Industry-Specific Modules:** Domain-tailored page sections, service catalogs, seasonal messaging, and conversion patterns—beginning with US landscaping.
- **Independent Client Configurations:** Declarative, schema-validated per-client configurations (branding, service areas, services, testimonials, lead routing) decoupled from core code.
- **Independent Client Deployments:** Each client website can be built and deployed independently on edge infrastructure without coupling client release cycles.
- **Future Client Portal (Phase 2):** A database-backed portal enabling client self-serve customization, content management, and analytics/lead reporting.

---

## Technology Direction

### Confirmed Stack & Infrastructure Preferences
- **Runtime:** Node.js (`>=22.0.0`)
- **Language:** TypeScript (`~5.7.3`)
- **UI & Framework:** React, Next.js (`apps/site-engine` planned), Tailwind CSS
- **Monorepo:** `pnpm` workspaces (`pnpm@9.15.4`)
- **Schema Validation:** Zod (`packages/config-schema` planned)
- **Source Control:** GitHub (`halden-studio`)
- **Infrastructure Provider:** Cloudflare

> Several implementation details (such as Cloudflare deployment adapter, Phase 2 database/auth providers, and monorepo task orchestration) remain **proposed** and are tracked in [`docs/DECISIONS.md`](./docs/DECISIONS.md).

---

## Project Structure

The monorepo directory skeleton is initialized (`Block 2`). Application source code and feature packages remain empty until upcoming blocks:

```text
halden-studio/
├── apps/
│   ├── site-engine/           # [Initialized skeleton] Shared Next.js website engine
│   └── portal/                # [Planned - Phase 2] Database-backed client portal
├── packages/
│   ├── core/                  # [Initialized skeleton] Reusable core framework & UI primitives
│   ├── industries/            # [Initialized skeleton] Industry modules (US landscaping first)
│   ├── config-schema/         # [Initialized skeleton] Zod client & module config schemas
│   └── shared-types/          # [Initialized skeleton] Shared TypeScript interfaces & types
├── clients/                   # [Initialized folder] Independent client configurations
├── docs/                      # Architecture, roadmap, status, logs, and decisions
├── package.json               # Root pnpm workspace manifest
├── pnpm-workspace.yaml        # Workspace package globs
├── tsconfig.base.json         # Shared strict TypeScript compiler settings
├── .npmrc                     # pnpm workspace linking & peer settings
├── .gitignore                 # Repository ignore rules
├── .env.example               # Placeholder environment variable template
├── GEMINI.md                  # Persistent instructions for Gemini coding sessions
└── AGENTS.md                  # General coding-agent guidelines
```

---

## Development Phases

- **Phase 0 — Foundation:** Documentation and governance (Block 1 — Complete) and monorepo initialization (Block 2 — Complete).
- **Phase 1 — Core WaaS & US Landscaping:** Shared types & Zod configuration schema engine, Core Framework, US Landscaping Industry Module, Next.js site engine (`apps/site-engine`), reference client configuration, and independent Cloudflare deployment pipeline.
- **Phase 2 — Client Portal & Expansion:** Database and authentication layer, client portal for customization and content management (CMS), analytics/lead reporting, and additional local service industry modules.

See [`docs/ROADMAP.md`](./docs/ROADMAP.md) for the complete breakdown of phases and blocks.

---

## Getting Started (Once Implementation Begins)

Before writing any code or initializing the repository workspace:

1. **Read the project documentation in full:**
   - [`GEMINI.md`](./GEMINI.md)
   - [`AGENTS.md`](./AGENTS.md)
   - [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)
   - [`docs/ROADMAP.md`](./docs/ROADMAP.md)
   - [`docs/DECISIONS.md`](./docs/DECISIONS.md)
   - [`docs/CURRENT_STATUS.md`](./docs/CURRENT_STATUS.md)
2. **Verify prerequisites** (once Block 2 begins): Node.js (LTS), `pnpm`, and Git.
3. **Configure environment variables:** Copy `.env.example` to `.env.local` and supply local non-production values as needed. Never commit real secrets.
4. **Follow block-based execution:** Work strictly within the approved current block, run verification checks after changes, update project docs, and wait for explicit approval before starting the next block.
