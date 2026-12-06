# Halden Studio — Decision Register

This document tracks architectural and technical decisions for **Halden Studio**, distinguishing **Confirmed Decisions** from **Pending / Proposed Decisions**.

---

## Confirmed Decisions

| ID | Category | Decision | Notes |
|---|---|---|---|
| **CD-01** | Business & Brand | Project name is **Halden Studio** (`halden-studio`). | Website-as-a-Service (WaaS) platform. |
| **CD-02** | Target Market | Initial target market is **US landscaping businesses**, expanding later to other local service industries. | Drives Phase 1 Industry Module scope. |
| **CD-03** | Architecture | **Configuration-driven three-layer architecture**: Core Framework, Industry Modules, Client Configuration. | Must support independent client configurations and independent deployments. |
| **CD-04** | Phasing | **Phase 1** delivers static/edge configuration-driven client websites; **Phase 2** adds a database-backed client portal, customization, CMS, and analytics. | Keeps Phase 1 lean and fast to ship. |
| **CD-05** | Core Stack | Preferred core technologies: **Node.js, TypeScript, React, Next.js, Tailwind CSS, pnpm workspaces, Zod, GitHub**. | Approved stack direction. |
| **CD-06** | Infrastructure | Preferred infrastructure provider is **Cloudflare**. | Applies to hosting/edge delivery and related services. |
| **CD-07** | Governance | Block-based development documented in `GEMINI.md`, `AGENTS.md`, and `docs/*` with explicit approval gates between blocks. | Enforced for all sessions. |

---

## Pending / Proposed Decisions

> Items below are **not finalized**. Resolve before starting the dependent implementation blocks.

### PD-01: Cloudflare Deployment Mode for Next.js `[PROPOSED]`
- **Options:**
  1. **Static Export (`output: 'export'`) on Cloudflare Pages** — simplest, zero-cold-start, ideal if Phase 1 pages are purely configuration-driven and forms submit to a lightweight Cloudflare Function/Worker.
  2. **SSR / Edge via `@opennextjs/cloudflare` (Cloudflare Workers)** — supports dynamic Next.js server features immediately, at higher configuration complexity.
- **Impacts:** Block 4, Block 6.

### PD-02: Independent Client Build & Packaging Model `[PROPOSED]`
- **Options:**
  1. **Single Parameterized Site App + Per-Client Configs:** One Next.js app template reads `HALDEN_CLIENT_ID` at build time and produces an independent deploy artifact per client.
  2. **Thin Per-Client Next.js Apps (`clients/<slug>`)** importing shared Core + Industry packages.
- **Impacts:** Block 2, Block 6.

### PD-03: Monorepo Task Runner `[PROPOSED]`
- **Options:**
  1. **`pnpm` workspaces only** (recursive scripts).
  2. **`pnpm` workspaces + Turborepo** (`turbo.json`) for cached builds/typechecks across packages and client builds.
- **Impacts:** Block 2.

### PD-04: Phase 1 Lead-Capture & Spam Protection Backend `[PROPOSED]`
- **Question:** How should contact/estimate forms on Phase 1 client sites submit and route leads?
- **Proposed Default:** Cloudflare Pages Function / Worker endpoint + Cloudflare Turnstile + transactional email/webhook provider (provider TBD).
- **Impacts:** Block 4, Block 6.

### PD-05: Custom Domain & Cloudflare Provisioning Workflow `[PROPOSED]`
- **Question:** In Phase 1, will each client receive an independent Cloudflare Pages project provisioned manually/via Terraform/API, or Cloudflare for SaaS custom hostnames?
- **Impacts:** Block 6.

### PD-06: Phase 2 Database, Auth, CMS & Analytics Stack `[PROPOSED]`
- **Questions:**
  - Database: Cloudflare D1 vs. external PostgreSQL (e.g., Neon / Supabase / Cloud SQL).
  - ORM: Drizzle ORM vs. Prisma.
  - Authentication: Auth.js / Better Auth / Clerk / Supabase Auth.
  - Analytics: Cloudflare Web Analytics vs. first-party event tracking vs. Plausible/PostHog.
- **Impacts:** Block 8–10 (Phase 2).

### PD-07: Pre-existing AI Studio Bootstrap Files & Runtime Tooling `[PENDING]`
- **Context:** Before Documentation Block 1, minimal Vite/React files (`package.json`, `vite.config.ts`, `index.html`, `metadata.json`, `tsconfig.json`, `src/`, `bun.lock`) were created so the AI Studio preview server could boot on port 3000. Additionally, AI Studio natively provisions `npm` in the container, while the approved Halden Studio stack specifies `pnpm` workspaces and Next.js.
- **Decision Needed:** Confirm cleanup/removal of the Vite bootstrap files prior to Block 2 and confirm whether Block 2+ development will target local/CI `pnpm` workflows, AI Studio preview compatibility, or both.
- **Impacts:** Block 2.
