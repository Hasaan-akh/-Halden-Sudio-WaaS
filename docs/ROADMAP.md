# Halden Studio — Development Roadmap

> Tracks development phases and blocks for **Halden Studio**.  
> Phase 1 (Blocks 1–8) is complete; Phase 2 (`apps/portal`, database, auth, analytics, additional verticals) and external live Cloudflare deployment/email provider wiring remain pending.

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

### Block 3 — Shared Types & Zod Configuration Schema Engine *(Completed)*
- Implemented `packages/shared-types` (`@halden-studio/shared-types`) and `packages/config-schema` (`@halden-studio/config-schema`) using Zod.
- Defined Layer 1 common client schemas (business info, branding/theme, contact/lead routing, services, service areas, testimonials, gallery assets, SEO, website config) and extensible industry composition helper (`createIndustryClientConfigSchema`).
- Added and ran unit tests using Node's built-in test runner for valid, minimal, invalid, and industry-extended configurations.

### Block 4 — Initialize Next.js Website Engine (`apps/site-engine`) *(Completed)*
- Configured Next.js 15 App Router, React 19, TypeScript, and Tailwind CSS v4 inside `apps/site-engine`.
- Wired `apps/site-engine` to `@halden-studio/shared-types` and `@halden-studio/config-schema` via `workspace:*` and `transpilePackages`.
- Created root layout and placeholder homepage verifying shared workspace imports, plus dev/build/typecheck scripts.

### Block 5 — Core Design System (`packages/core`) *(Completed)*
- Defined CSS variable design tokens (colors, typography, spacing, border radius, shadows, breakpoints) and Tailwind CSS v4 `@theme` mappings in `packages/core`.
- Built configurable theme utilities (`ThemeProvider`, `resolveThemeVariables`, `getContrastForeground`, `DEMO_THEME_PRESETS`) and 5 core UI primitives (`Button`, `Container`, `Section`, `Heading`, `Link`).
- Verified SSR/theme/typography-scale unit tests (`3/3`).

### Block 6 — US Landscaping Industry Module (`packages/industries`) *(Completed)*
- Implemented the US Landscaping vertical inside `packages/industries` extending Core & Config Schemas.
- Built landscaping schemas, client-agnostic content/SEO helpers, 8 reusable landscaping section components, and `4/4` unit/SSR tests.

### Blocks 6.1–6.3 — Production Website Shell (`apps/site-engine`) *(Completed)*
- Integrated validated client configuration loading via `HALDEN_CLIENT_ID` (`clients/oakridge-outdoor`), accessible Website Shell + dynamic `SectionRenderer`, SEO (`Metadata`, `sitemap.xml`, `robots.txt`, `LandscapingBusiness` JSON-LD), Next.js `output: 'export'` (`PD-01`), and Cloudflare Pages Functions + Turnstile lead capture (`PD-04`).

### Block 7 — Reference Client & Cloudflare Deployment Readiness *(Completed)*
- Finalized reference client `clients/oakridge-outdoor/client.config.json` and `clients/oakridge-outdoor/README.md`, hardened `leadRouting` isolation from client HTML/JS, added Turnstile form slot wiring, configured `apps/site-engine/wrangler.toml`, `apps/site-engine/public/_headers`, and root `/functions/api/leads.ts`, verified static export (`apps/site-engine/out/`), and updated `.env.example`, `README.md`, and `docs/*`.
- Deferred external steps: live Cloudflare Pages deploy, domain provisioning (`PD-05`), and transactional email provider integration (`PD-04` `[OPEN]`).

### Block 8 — Multi-Client Isolation & CI/CD *(Completed — Awaiting Approval)*
- Added multi-client discovery, duplicate ID/domain detection, asset existence validation, per-client `public/` asset staging/cleanup, strict missing-client build failure, and isolated `dist/clients/<client-id>/` outputs across cross-platform Node scripts.
- Added non-production test fixture `tests/fixtures/clients/cedar-creek-fixture/` and automated cross-client isolation, security, and dual independent build tests.
- Configured GitHub Actions CI (`.github/workflows/ci.yml`) and manual `workflow_dispatch` deploy workflow (`.github/workflows/deploy-client.yml`).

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
