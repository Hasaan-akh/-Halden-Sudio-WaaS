# Halden Studio — Development Roadmap

> Tracks development phases and blocks for **Halden Studio**.  
> Blocks 1–3 are complete; UI, industry, site-engine, client, and deployment blocks remain **Not Started**.

---

## Phase 0: Foundation & Governance

### Block 1 — Documentation & Repository Governance *(Completed)*
- Established `README.md`, `GEMINI.md`, `AGENTS.md`, `.gitignore`, `.env.example`, and `docs/*`.
- Captured architectural layers, stack preferences, and decision register.

### Block 2 — Monorepo & Tooling Initialization *(Completed)*
- Activated `pnpm@9.15.4` via Corepack on Node.js `v22.23.5`.
- Created root `package.json`, `pnpm-workspace.yaml`, `.npmrc`, and `tsconfig.base.json`.
- Created initial workspace directories and minimal manifests for `apps/site-engine`, `packages/core`, `packages/industries`, `packages/config-schema`, `packages/shared-types`, and `clients/`.
- Installed `typescript@~5.7.3` at workspace root and verified workspace recognition and TypeScript configurations.

---

## Phase 1: Core WaaS Framework & US Landscaping Vertical

### Block 3 — Shared Types & Zod Configuration Schema Engine *(Completed — Awaiting Approval for Block 4)*
- Implemented `packages/shared-types` (`@halden-studio/shared-types`) and `packages/config-schema` (`@halden-studio/config-schema`) using Zod.
- Defined Layer 1 common client schemas (business info, branding/theme, contact/lead routing, services, service areas, testimonials, gallery assets, SEO, website config) and extensible industry composition helper (`createIndustryClientConfigSchema`).
- Added and ran unit tests using Node's built-in test runner for valid, minimal, invalid, and industry-extended configurations.

### Block 4 — Core Framework UI & SEO Primitives *(Not Started)*
- Implement `packages/core` with reusable Tailwind-ready layout shells, header/footer primitives, theme token mapping, SEO metadata/JSON-LD helpers, and lead-capture form abstractions.

### Block 5 — US Landscaping Industry Module *(Not Started)*
- Implement the US Landscaping vertical inside `packages/industries` extending Core & Config Schemas.
- Build landscaping-specific sections (services overview, lawn/hardscape detail blocks, seasonal messaging, service-area coverage, project gallery, reviews, estimate request form) and schema tests.

### Block 6 — Next.js Site Engine (`apps/site-engine`) *(Not Started)*
- Initialize Next.js + React + Tailwind CSS inside `apps/site-engine`.
- Wire `apps/site-engine` to load validated client configurations and render Core + Industry modules cleanly.

### Block 7 — Reference Client Configuration & Independent Cloudflare Deployment *(Not Started)*
- **Prerequisites:** Resolve `PD-01` (Cloudflare Pages static vs. OpenNext/Workers), `PD-04` (lead handler), and `PD-05` (domain provisioning) in `docs/DECISIONS.md`.
- Create a realistic sample US landscaping client configuration under `clients/`.
- Wire independent per-client build and Cloudflare deployment workflow.

### Block 8 — Multi-Client Isolation & CI Verification *(Not Started)*
- Add a second distinct test client configuration to verify strict build/branding/SEO isolation.
- Configure automated GitHub Actions checks (typecheck, lint, schema tests, build).

---

## Phase 2: Database-Backed Client Portal, CMS & Multi-Industry Expansion

### Block 9 — Phase 2 Infrastructure, Database & Auth Design *(Not Started)*
- Finalize database, ORM, media storage, and authentication choices (`PD-06`) in `docs/DECISIONS.md`.
- Design multi-tenant data model bridging base schemas with database-backed client overrides.

### Block 10 — Client Portal MVP & Content Management *(Not Started)*
- Build `apps/portal` with authenticated client access.
- Allow clients to edit approved content (services, service areas, hours, gallery items, reviews) validated against `@halden-studio/config-schema`, and trigger site updates.

### Block 11 — Analytics & Lead Management *(Not Started)*
- Integrate privacy-friendly analytics and lead submission tracking into `apps/portal`.

### Block 12 — Additional Local Service Industry Modules *(Not Started)*
- Expand `packages/industries` with additional verticals (e.g., HVAC, plumbing, roofing, tree care).
