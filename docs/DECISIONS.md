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
| **PD-04** | Lead Capture Backend | **Selected:** Cloudflare Pages Functions + Cloudflare Turnstile + transactional email API, plus **Phase 1 WhatsApp-first lead option** (`whatsapp` default for new clients, `email`, `both`, `manual`). | `[DECIDED]` for Phase 1; WhatsApp generates safe `wa.me` links requiring user Send; email provider adapter remains open (`LeadEmailAdapter`). |
| **CD-09** | Internal Creation Portal (`apps/portal`) | Private admin-only Next.js 15 workspace separate from static client exports (`apps/site-engine`), secured via Web-Crypto PBKDF2/HMAC auth, CSRF origin guards, R2/KV or local workspace storage, and explicit deploy approval. | Keeps public client bundles 100% static and isolated from admin routes, assets, and billing metadata. |
| **CD-10** | Multi-Page & Single-Page Support | `apps/site-engine` uses optional catch-all `[[...slug]]/page.tsx` driven by `website.structure`, supporting both single-page (`oakridge-outdoor`) and multi-page routes (`/about`, `/services/<id>`, etc.). | Preserves `output: 'export'` compatibility and skips disabled pages from export & sitemap. |

### PD-01: Cloudflare Deployment Mode for Next.js `[DECIDED]`
- **Selected Option:** Option 1 — **Next.js Static Export (`output: 'export'`) hosted on Cloudflare Pages** for public client websites (`apps/site-engine`), paired with a separate private admin workspace (`apps/portal`).
- **Rationale:** Client websites remain ultra-fast static exports with zero admin attack surface, while the internal dashboard handles onboarding, R2/KV storage, asset validation, preview, and explicit-approval deployments.

### PD-04: Phase 1 Lead-Capture & Spam Protection Backend `[DECIDED]`
- **Selected Architecture:**
  - **WhatsApp-First Phase 1 Option:** New portal-onboarded clients default to `contact.leadHandling.mode: "whatsapp"`, constructing clean `https://wa.me/<digits>?text=...` links from the configured business WhatsApp number without requiring an external email provider.
  - **Email / Webhook Backend:** **Cloudflare Pages Functions** (`functions/api/leads.ts`) + **Cloudflare Turnstile** + provider-independent `LeadEmailAdapter` (`recipientEmail`, `ccEmails`, `webhookUrl`).
- **Remaining Open Sub-Decisions:** The specific transactional email API provider (e.g., Resend, Postmark, SendGrid) for automated email delivery remains `[OPEN]` until activated.

---

## Pending / Proposed Decisions

> Items below are **not finalized**. Resolve before starting the dependent implementation blocks.

### PD-03: Monorepo Task Runner `[PROPOSED]`
- **Options:**
  1. **`pnpm` workspaces + cross-platform Node scripts** (`scripts/*.mjs` — active through Phase 1).
  2. **`pnpm` workspaces + Turborepo** (`turbo.json`) for cached builds/typechecks across packages as client count scales.
- **Impacts:** Future build/CI caching optimization.

### PD-05: Custom Domain & Cloudflare Provisioning Workflow `[PROPOSED]`
- **Question:** As client volume grows, will new Cloudflare Pages projects and custom domains be provisioned manually, via Terraform/API automation, or via Cloudflare for SaaS custom hostnames?
- **Impacts:** Operational onboarding automation beyond manual `deploy-client.yml` / Pages Git setup and portal Cloudflare Wrangler deployment.

### PD-06: Phase 2 Self-Service Client Portal & Analytics Stack `[PROPOSED]`
- **Questions:**
  - Multi-tenant client login & role-based access control (beyond internal Halden Studio admin auth).
  - Relational database (Cloudflare D1 vs. PostgreSQL) and privacy-friendly analytics.
- **Impacts:** Phase 2 self-service client portal blocks.
