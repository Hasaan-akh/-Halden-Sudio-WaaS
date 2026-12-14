# Reference Client: Oakridge Outdoor & Turf (`oakridge-outdoor`)

Reference US landscaping client configuration for the Halden Studio Website Engine (`us-landscaping` module).

## Placeholder & Demonstration Details

All contact and business records in `client.config.json` are **demonstration placeholders** for local/staging verification:

- **Phone:** `(919) 555-0182` (US `555-01xx` fictional range)
- **Domains:** `oakridgeoutdoor.example`, `www.oakridgeoutdoor.example` (IANA `.example` reserved domain)
- **Emails:** `hello@oakridgeoutdoor.example`, `estimates@oakridgeoutdoor.example`, `dispatch@oakridgeoutdoor.example`
- **Street Address & License:** `842 Glenwood Ave, Raleigh, NC 27605` / `NC-LSC-2094`
- **Testimonials & Assets:** Sample local reviews and local SVG illustrations under `clients/oakridge-outdoor/public/images/oakridge/`

Replace these values before assigning a real client domain or live lead inbox.

## Local Build & Static Export

From the monorepo root:

```bash
HALDEN_CLIENT_ID=oakridge-outdoor npm run build
```

Static output is emitted to `dist/clients/oakridge-outdoor/` (and `apps/site-engine/out/`).

## Cloudflare Pages Deployment Settings & Variables

- **Cloudflare Pages Git Integration:**
  - **Root directory:** `/`
  - **Production branch:** `main`
  - **Build command:** `COREPACK_ENABLE_DOWNLOAD_PROMPT=0 corepack pnpm install --frozen-lockfile && npm run build`
  - **Build output directory:** `dist/clients/oakridge-outdoor`
- **Build-time Environment Variables:**
  - `HALDEN_CLIENT_ID=oakridge-outdoor`
  - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` *(optional public Turnstile site key)*
- **Cloudflare Pages Functions runtime (`functions/api/leads.ts`):**
  - `HALDEN_LEAD_RECIPIENT_EMAIL=estimates@oakridgeoutdoor.example` *(replace with live owner email)*
  - `HALDEN_LEAD_CC_EMAILS=dispatch@oakridgeoutdoor.example` *(optional)*
  - `HALDEN_LEAD_SUBJECT_PREFIX=[Oakridge Estimate]` *(optional)*
  - `HALDEN_LEAD_WEBHOOK_URL` *(optional JSON webhook endpoint)*
  - `TURNSTILE_SECRET_KEY` *(Cloudflare Turnstile secret; required when Turnstile verification is enabled)*
