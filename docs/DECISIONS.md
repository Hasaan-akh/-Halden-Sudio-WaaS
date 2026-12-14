# Halden Studio — Decision Register

This document tracks architectural and technical decisions for **Halden Studio**, distinguishing **Confirmed Decisions** from **Pending / Proposed Decisions**.

---

## Confirmed Decisions

| ID | Category | Decision | Notes |
|---|---|---|---|
| **CD-01** | Business & Brand | Project name is **Halden Studio** (`halden-studio`). | Website-as-a-Service (WaaS) platform. |
| **CD-02** | Target Market | Initial target market is **US landscaping businesses**, expanding later to other local service industries. | Drives Phase 1 Industry Module scope. |
| **CD-03** | Architecture | **Configuration-driven three-layer architecture**: Core Framework, Industry Modules, Client Configuration. | Supports independent per-client configs, per-client `public/` asset isolation, and isolated `dist/clients/<id>/` builds. |
| **CD-04** | Phasing | **Phase 1** delivers static/edge configuration-driven client websites; **Phase 2** adds a database-backed client portal, customization, CMS, and analytics. | Keeps Phase 1 lean and fast to ship. |
| **CD-05** | Core Stack | Confirmed foundation stack: **Node.js `>=22.0.0`**, **TypeScript `~5.7.3`**, **React**, **Next.js**, **Tailwind CSS**, **`pnpm@9.15.4` workspaces**, **Zod**, **GitHub**. | Monorepo tooling initialized in Block 2; cross-platform CLI & GitHub Actions CI/CD added in Block 8. |
| **CD-06** | Infrastructure | Preferred infrastructure provider is **Cloudflare**. | Applies to hosting/edge delivery and related services. |
| **CD-07** | Governance | Block-based development documented in `GEMINI.md`, `AGENTS.md`, and `docs/*` with explicit approval gates between blocks. | Enforced for all sessions. |
| **CD-08** | Monorepo Layout & Engine Model | Monorepo uses `apps/site-engine`, `packages/core`, `packages/industries`, `packages/config-schema`, `packages/shared-types`, and `clients/` with a shared parameterized `site-engine`. | Resolves former `PD-02` and `PD-07`; temporary Vite bootstrap files removed in Block 2. |
| **PD-01** | Cloudflare Deployment Mode | **Selected Option 1:** Next.js Static Export (`output: 'export'`) hosted on Cloudflare Pages. | `[DECIDED]` for Phase 1; one client per build (`dist/clients/<id>/`); `@opennextjs/cloudflare` kept as a future alternative. |
| **PD-04** | Lead Capture Backend | **Selected:** Cloudflare Pages Functions + Cloudflare Turnstile + transactional email API, supporting `leadRouting` (`recipientEmail`, `ccEmails`, `webhookUrl`). | `[DECIDED]` for Phase 1; specific email provider remains open (`LeadEmailAdapter` interface implemented). |

### PD-01: Cloudflare Deployment Mode for Next.js `[DECIDED]`
- **Selected Option:** Option 1 — **Next.js Static Export (`output: 'export'`) hosted on Cloudflare Pages**.
- **Rationale:** Phase 1 client websites are primarily content-driven and do not require Next.js server-side rendering.
- **Limitations:** Next.js API routes, server-side cookies, and other server-dependent features are unavailable with static export.
- **Future Alternative:** Keep **`@opennextjs/cloudflare`** (Cloudflare Workers) as a possible future alternative if dynamic server-side functionality becomes necessary.
- **Impacts:** Site Engine & Cloudflare Deployment blocks.

### PD-04: Phase 1 Lead-Capture & Spam Protection Backend `[DECIDED]`
- **Selected Architecture:**
  - **Submission Backend:** **Cloudflare Pages Functions** as the form submission endpoint.
  - **Spam Protection:** **Cloudflare Turnstile**.
  - **Lead Delivery:** **Transactional email API** to deliver leads to the business owner.
  - **Configuration Support:** Must support the existing `leadRouting` configuration (`recipientEmail`, `ccEmails`, and `webhookUrl`).
- **Remaining Open Sub-Decisions:** The specific transactional email provider (e.g., Resend, Postmark, SendGrid, etc.) remains undecided (`[OPEN]`).
- **Impacts:** Core Framework & Site Engine lead-capture blocks.

---

## Pending / Proposed Decisions

> Items below are **not finalized**. Resolve before starting the dependent implementation blocks.

### PD-03: Monorepo Task Runner `[PROPOSED]`
- **Options:**
  1. **`pnpm` workspaces + cross-platform Node scripts** (`scripts/*.mjs` — active through Phase 1).
  2. **`pnpm` workspaces + Turborepo** (`turbo.json`) for cached builds/typechecks across packages and multi-client builds as client count scales.
- **Impacts:** Future build/CI caching optimization.

### PD-05: Custom Domain & Cloudflare Provisioning Workflow `[PROPOSED]`
- **Question:** As client volume grows, will new Cloudflare Pages projects and custom domains be provisioned manually, via Terraform/API automation, or via Cloudflare for SaaS custom hostnames?
- **Impacts:** Operational onboarding automation beyond manual `deploy-client.yml` / Pages Git setup.

### PD-06: Phase 2 Database, Auth, CMS & Analytics Stack `[PROPOSED]`
- **Questions:**
  - Database: Cloudflare D1 vs. external PostgreSQL (e.g., Neon / Supabase / Cloud SQL).
  - ORM: Drizzle ORM vs. Prisma.
  - Authentication: Auth.js / Better Auth / Clerk / Supabase Auth.
  - Analytics: Cloudflare Web Analytics vs. first-party event tracking vs. Plausible/PostHog.
- **Impacts:** Phase 2 blocks.
