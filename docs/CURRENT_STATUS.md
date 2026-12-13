# Halden Studio — Current Status

**Last Updated:** 2026-12-13  
**Active Block:** Blocks 6.1–6.3 — Production Website Shell (`Completed — Awaiting Approval for Block 7 / Block 8`)

---

## Status Summary

- **Documentation Block 1:** Completed
- **Development Block 2 (Monorepo Initialization):** Completed
- **Development Block 3 (Shared Types & Configuration Schemas):** Completed
- **Development Block 4 (Initialize Next.js Website Engine):** Completed
- **Development Block 5 (Core Design System in `packages/core`):** Completed
- **Development Block 6 (US Landscaping Industry Module in `packages/industries`):** Completed
- **Blocks 6.1–6.3 (Production Website Shell in `apps/site-engine` & Reference Client Config):** Completed — **awaiting user review and approval**
- **Cloudflare Pages Deployment & Multi-Client CI (Block 7 / Block 8):** Pending

---

## Current Block

**Blocks 6.1–6.3 (Production Website Shell)** converted `apps/site-engine` from `DesignSystemDemo` into a configuration-driven, statically exported (`output: 'export'`) business website engine backed by Zod-validated client configurations under `clients/`, `@halden-studio/core`, and `@halden-studio/industries`.

---

## Completed Work

- **Block 1 (Completed):** Established permanent documentation, governance rules, `.gitignore`, `.env.example`, and `docs/*`.
- **Block 2 (Completed):** Initialized `pnpm@9.15.4` monorepo workspace, `tsconfig.base.json`, and workspace package skeletons.
- **Block 3 (Completed):** Implemented `@halden-studio/shared-types` and `@halden-studio/config-schema` (Zod schemas, validators, industry extension composer, and 5 unit tests).
- **Block 4 (Completed):** Initialized Next.js 15 App Router, React 19, TypeScript, and Tailwind CSS v4 inside `apps/site-engine` connected to workspace packages.
- **Block 5 (Completed):** Implemented `@halden-studio/core` design tokens (including Tailwind v4 `@theme inline` color and typography scale bridging), `ThemeProvider`, 5 UI primitives (`Button`, `Container`, `Section`, `Heading`, `Link`), and unit/SSR tests (`3/3`).
- **Block 6 (Completed):** Implemented `@halden-studio/industries` (`us-landscaping`) schemas, client-agnostic content/SEO default helpers, 8 reusable landscaping section components, and `4/4` unit/SSR tests.
- **Blocks 6.1–6.3 (Completed):**
  - **Block 6.1 — Client Configuration Integration:** Created `apps/site-engine/src/lib/client-config.ts` (`resolveClientsDirectory`, `resolveClientId`, `loadClientConfig`) reading `clients/<HALDEN_CLIENT_ID>/client.config.json` with strict slug checks, missing/malformed error handling, `validateLandscapingClientConfig` validation, and `business.id` matching. Added reference client `clients/oakridge-outdoor/client.config.json` and local assets in `apps/site-engine/public/images/oakridge/`.
  - **Block 6.2 — Production Website Shell:** Removed `DesignSystemDemo.tsx` and built `SiteHeader`, `MobileNavigation`, `SiteFooter`, `SectionWrapper`, `SiteShell`, and `SectionRenderer` (ordered dynamic rendering over `website.sections.enabledSections`, feature flag handling, strict error on unsupported sections). Added `@source "../../../../packages/industries/src";` in `globals.css`.
  - **Block 6.3 — SEO, Static Export & Lead Capture Infrastructure:** Added `apps/site-engine/src/lib/seo.ts` (`buildSiteMetadata`, `buildSitemapEntries`, `buildRobotsConfig`, `buildLocalBusinessJsonLd`, XSS-safe `serializeJsonLd`), wired `layout.tsx`, `page.tsx`, `sitemap.ts`, and `robots.ts`, enabled `output: 'export'` and `images: { unoptimized: true }` in `next.config.ts`, built `LeadEstimateSectionClient` + `src/lib/lead-capture.ts`, and added Cloudflare Pages Function `functions/api/leads.ts` supporting Zod validation, Turnstile verification, and `HALDEN_LEAD_WEBHOOK_URL` webhook routing (`PD-04`).
  - **Verification:** Verified `18/18` unit/SSR tests (`3` core, `5` config-schema, `4` industries, `6` site-engine), full workspace typecheck, `next build` static export into `apps/site-engine/out/`, and strict rejection when `HALDEN_CLIENT_ID=""`.

---

## Outstanding Work

- **Block 7 Deployment Wiring:** Configure Cloudflare Pages deployment pipeline, environment variable binding, and domain provisioning (`PD-05`), plus choose and wire the specific transactional email provider in `functions/api/leads.ts` (left `[OPEN]` in `PD-04`).
- **Block 8:** Multi-Client Isolation & CI Verification (add a second test client under `clients/`, GitHub Actions CI workflow).
- **Blocks 9–12:** Phase 2 Client Portal (`apps/portal`), CMS, Analytics, and Additional Industry Modules.

---

## Blockers & Notes

- **No blockers** for Blocks 6.1–6.3.
- **Environment Note:** `apps/site-engine`'s `dev` and `build` scripts default unset `HALDEN_CLIENT_ID` to `oakridge-outdoor` via `${HALDEN_CLIENT_ID-oakridge-outdoor}` so empty `HALDEN_CLIENT_ID=""` still fails strictly as required while local/CI preview commands work out of the box.
- **Confirmed vs. Pending Decisions:** `PD-01` and `PD-04` are `[DECIDED]` in `docs/DECISIONS.md` (transactional email provider remains `[OPEN]`); `PD-03`, `PD-05`, and `PD-06` remain `[PROPOSED]`.

---

## Exact Next Action

**Awaiting user approval:** Review the production website shell (`apps/site-engine`), reference client `oakridge-outdoor`, static export (`apps/site-engine/out`), and lead capture scaffolding, then approve moving to Cloudflare deployment wiring / transactional email provider selection (**Block 7** finalization) or **Block 8 — Multi-Client Isolation & CI Verification**.
