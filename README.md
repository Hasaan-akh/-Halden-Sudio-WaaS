# Halden Studio

**Halden Studio** is a Website-as-a-Service (WaaS) platform built to deliver, manage, and scale high-converting websites for local service businesses—starting with **US landscaping businesses** and expanding into adjacent local service verticals.

> **Project Status:** Documentation Block 1 (awaiting review and approval).  
> No monorepo workspace or application source code has been initialized yet.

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
- **Runtime:** Node.js
- **Language:** TypeScript
- **UI & Framework:** React, Next.js, Tailwind CSS
- **Monorepo:** pnpm workspaces
- **Schema Validation:** Zod
- **Source Control:** GitHub (`halden-studio`)
- **Infrastructure Provider:** Cloudflare

> Several implementation details (such as Cloudflare deployment adapter, Phase 2 database/auth providers, and monorepo task orchestration) remain **proposed** and are tracked in [`docs/DECISIONS.md`](./docs/DECISIONS.md).

---

## Planned Project Structure

The structure below describes the **planned** modular monorepo layout (not yet created):

```text
halden-studio/
├── docs/                      # Architecture, roadmap, status, logs, and decisions
├── packages/
│   ├── core/                  # [Planned] Shared framework, config schemas, UI primitives, SEO
│   └── modules/
│       └── landscaping/       # [Planned] US landscaping industry module (Phase 1)
├── clients/
│   └── <client-slug>/         # [Planned] Independent client configurations & site entrypoints
├── apps/
│   └── portal/                # [Planned - Phase 2] Database-backed client portal
├── GEMINI.md                  # Persistent instructions for Gemini coding sessions
├── AGENTS.md                  # General coding-agent guidelines
├── .env.example               # Placeholder environment variable template
└── .gitignore                 # Repository ignore rules
```

---

## Development Phases

- **Phase 0 — Foundation:** Documentation and governance (Block 1), followed by monorepo and tooling initialization (Block 2).
- **Phase 1 — Core WaaS & US Landscaping:** Configuration engine with Zod, reusable Core Framework, US Landscaping Industry Module, reference client configuration, and independent Cloudflare deployment pipeline.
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
