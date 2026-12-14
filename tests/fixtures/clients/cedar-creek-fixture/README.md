# Cedar Creek Lawn & Stone (TEST FIXTURE ONLY)

> **Warning:** This directory is a **non-production test fixture** used exclusively by automated multi-client isolation, schema validation, and independent build tests.  
> It must **never** be deployed as a production client.

- **Client ID (`HALDEN_CLIENT_ID`):** `cedar-creek-fixture`
- **Industry:** `us-landscaping`
- **Clients Directory Override for Testing:** `HALDEN_CLIENTS_DIR=tests/fixtures/clients`
- **Purpose:** Verify strict build-time isolation against `clients/oakridge-outdoor/` (branding, typography scale, section ordering, SEO metadata, local SVG assets, contact data, and `leadRouting` exclusion).
