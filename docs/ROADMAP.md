# Halden Studio — Development Roadmap

> **Note:** No application or monorepo implementation blocks have been completed yet.  
> This roadmap breaks future work into small, reviewable blocks aligned with our block-based workflow.

---

## Phase 0: Foundation & Governance

### Block 1 — Documentation & Repository Governance *(Current — Awaiting Review)*
- Establish `README.md`, `GEMINI.md`, `AGENTS.md`, `.gitignore`, `.env.example`, and `docs/*`.
- Capture initial architectural layers, confirmed stack preferences, and pending decisions.

### Block 2 — Monorepo & Tooling Initialization *(Not Started)*
- **Prerequisites:** Resolve pre-existing container bootstrap files decision and confirm monorepo conventions in `docs/DECISIONS.md`.
- Initialize `pnpm` workspaces (`pnpm-workspace.yaml`), root `package.json`, shared TypeScript configuration, ESLint/Prettier formatting, and baseline test runner.

---

## Phase 1: Core WaaS Framework & US Landscaping Vertical

### Block 3 — Core Configuration & Zod Schema Engine *(Not Started)*
- Define Layer 1 Core Zod schemas (business profile, branding/theme tokens, navigation, SEO, contact/lead settings).
- Build configuration loader/validator with clear, human-readable schema error reporting.
- Write unit tests for valid and invalid configurations.

### Block 4 — Core Framework UI & SEO Primitives *(Not Started)*
- Build Layer 1 reusable Next.js + Tailwind CSS layout shell, header/footer, accessible UI primitives, and theme token mapping.
- Implement core SEO utilities (metadata generation, canonicals, `robots.txt`, `sitemap.xml`, `LocalBusiness` JSON-LD).
- Implement core lead-capture form abstractions.

### Block 5 — US Landscaping Industry Module *(Not Started)*
- Build Layer 2 module (`packages/modules/landscaping`) extending Core Zod schemas.
- Implement landscaping-specific sections (services overview, lawn/hardscape service detail blocks, seasonal messaging, service-area coverage, project gallery, customer reviews, estimate request form).
- Add unit/schema tests for landscaping module configuration validation.

### Block 6 — Reference Client Configuration & Independent Deployment Pipeline *(Not Started)*
- **Prerequisites:** Confirm Cloudflare deployment strategy (`Pages` static vs. `OpenNext`/Workers) and per-client build strategy in `docs/DECISIONS.md`.
- Create a realistic sample US landscaping client configuration under Layer 3 (`clients/`).
- Wire independent build and Cloudflare deployment scripts/configuration for a single client target.
- Add Phase 1 lead-submission handler (pending decision on Cloudflare Function/Worker + Turnstile/provider).

### Block 7 — Multi-Client Isolation & Verification *(Not Started)*
- Add a second distinct test client configuration to verify strict isolation between client builds, branding, SEO metadata, and assets.
- Establish automated CI checks (typecheck, lint, schema validation, build) via GitHub Actions.

---

## Phase 2: Database-Backed Client Portal, CMS & Multi-Industry Expansion

### Block 8 — Phase 2 Infrastructure, Database & Auth Design *(Not Started)*
- Finalize database, ORM, media storage, and authentication choices in `docs/DECISIONS.md`.
- Design multi-tenant data model bridging Git/base schemas with database-backed client overrides.

### Block 9 — Client Portal MVP & Content Management *(Not Started)*
- Build `apps/portal` with authenticated client access.
- Allow clients to update approved content (services, service areas, hours, gallery items, reviews) validated against Core + Industry Zod schemas, and trigger/publish site updates.

### Block 10 — Analytics & Lead Management *(Not Started)*
- Integrate privacy-friendly site analytics and lead tracking into the client portal.
- Provide lead inquiry history and conversion metrics per client.

### Block 11 — Additional Local Service Industry Modules *(Not Started)*
- Extract reusable patterns learned from US landscaping to launch additional Industry Modules (e.g., HVAC, plumbing, roofing, tree care).
