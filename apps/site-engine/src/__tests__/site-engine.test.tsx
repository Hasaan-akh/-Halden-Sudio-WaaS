import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadClientConfig, resolveClientId } from '../lib/client-config';
import {
  buildLocalBusinessJsonLd,
  buildRobotsConfig,
  buildSiteMetadata,
  buildSitemapEntries,
  serializeJsonLd,
} from '../lib/seo';
import {
  buildLeadDispatchPayload,
  parseLeadSubmission,
} from '../lib/lead-capture';
import { onRequestPost } from '../../functions/api/leads';
import { SiteShell } from '../components/shell/SiteShell';
import {
  resolveEnabledSections,
  SectionRenderer,
} from '../components/sections/SectionRenderer';

describe('@halden-studio/site-engine', () => {
  it('loads and validates the reference oakridge-outdoor configuration via HALDEN_CLIENT_ID', () => {
    const config = loadClientConfig({
      env: { HALDEN_CLIENT_ID: 'oakridge-outdoor' },
    });

    assert.equal(config.business.id, 'oakridge-outdoor');
    assert.equal(config.business.industry, 'us-landscaping');
    assert.equal(config.website.primaryDomain, 'oakridgeoutdoor.example');
    assert.equal(config.industryConfig.services.offersDesignBuild, true);
  });

  it('rejects missing client IDs, invalid IDs, missing files, malformed JSON, and invalid configs', () => {
    assert.throws(
      () => resolveClientId(undefined, {}),
      /Missing HALDEN_CLIENT_ID/
    );
    assert.throws(
      () => resolveClientId('   ', {}),
      /Missing HALDEN_CLIENT_ID/
    );
    assert.throws(
      () => resolveClientId('../etc/passwd'),
      /Invalid HALDEN_CLIENT_ID/
    );

    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'halden-clients-'));
    try {
      assert.throws(
        () => loadClientConfig({ clientId: 'non-existent', clientsDir: tempRoot }),
        /Client configuration file not found/
      );

      const badJsonDir = path.join(tempRoot, 'bad-json');
      fs.mkdirSync(badJsonDir, { recursive: true });
      fs.writeFileSync(path.join(badJsonDir, 'client.config.json'), '{ invalid json');
      assert.throws(
        () => loadClientConfig({ clientId: 'bad-json', clientsDir: tempRoot }),
        /Malformed JSON/
      );

      const invalidSchemaDir = path.join(tempRoot, 'invalid-schema');
      fs.mkdirSync(invalidSchemaDir, { recursive: true });
      fs.writeFileSync(
        path.join(invalidSchemaDir, 'client.config.json'),
        JSON.stringify({ business: { id: 'invalid-schema', industry: 'us-landscaping' } })
      );
      assert.throws(
        () => loadClientConfig({ clientId: 'invalid-schema', clientsDir: tempRoot }),
        /Invalid client configuration/
      );
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  });

  it('preserves configured section order, rejects unsupported section types, and handles optional sections', () => {
    const baseConfig = loadClientConfig({ clientId: 'oakridge-outdoor' });

    const reversed = {
      ...baseConfig,
      website: {
        ...baseConfig.website,
        sections: {
          ...baseConfig.website.sections,
          hero: undefined,
          enabledSections: ['services', 'testimonials', 'hero'],
        },
        features: {
          ...baseConfig.website.features,
          enableTestimonials: false,
        },
      },
    };

    assert.deepEqual(resolveEnabledSections(reversed), [
      'services',
      'testimonials',
      'hero',
    ]);

    const html = renderToStaticMarkup(
      <SiteShell config={reversed}>
        <SectionRenderer config={reversed} />
      </SiteShell>
    );

    assert.match(html, /Oakridge Outdoor &amp; Turf/);
    assert.match(html, /Landscaping &amp; Lawn Care Services/);
    assert.doesNotMatch(html, /What Local Homeowners Say/);
    assert.doesNotMatch(html, /Dependable Landscaping &amp; Outdoor Living in Raleigh, NC/);

    const unsupported = {
      ...baseConfig,
      website: {
        ...baseConfig.website,
        sections: {
          ...baseConfig.website.sections,
          enabledSections: ['hero', 'nonexistentSection'],
        },
      },
    };

    assert.throws(
      () => resolveEnabledSections(unsupported),
      /Unsupported section type "nonexistentSection"/
    );
  });

  it('renders full reference landscaping shell and sections cleanly', () => {
    const config = loadClientConfig({ clientId: 'oakridge-outdoor' });
    const html = renderToStaticMarkup(
      <SiteShell config={config}>
        <SectionRenderer config={config} />
      </SiteShell>
    );

    assert.match(html, /Skip to content/);
    assert.match(html, /Primary navigation/);
    assert.match(html, /Open navigation menu/);
    assert.match(html, /Dependable Landscaping &amp; Outdoor Living in Raleigh, NC/);
    assert.match(html, /NC Licensed Landscape Contractor/);
    assert.match(html, /North Hills Flagstone Patio &amp; Drainage/);
    assert.match(html, /What Local Homeowners Say/);
    assert.match(html, /Schedule Your On-Site Estimate/);
    assert.match(html, /Oakridge Outdoor &amp; Turf LLC\. All rights reserved\./);
  });

  it('generates config-driven SEO metadata, sitemap, robots, and LocalBusiness JSON-LD', () => {
    const config = loadClientConfig({ clientId: 'oakridge-outdoor' });
    const metadata = buildSiteMetadata(config);
    const sitemap = buildSitemapEntries(config);
    const robots = buildRobotsConfig(config);
    const jsonLd = buildLocalBusinessJsonLd(config);
    const serialized = serializeJsonLd({
      ...jsonLd,
      xssProbe: '<script>alert(1)</script>',
    });

    assert.equal(
      metadata.metadataBase?.toString(),
      'https://oakridgeoutdoor.example/'
    );
    assert.equal(metadata.description, config.seo.defaultDescription);
    assert.equal(sitemap[0]?.url, 'https://oakridgeoutdoor.example');
    assert.equal(robots.sitemap, 'https://oakridgeoutdoor.example/sitemap.xml');
    assert.equal(jsonLd['@type'], 'LandscapingBusiness');
    assert.equal(jsonLd.name, 'Oakridge Outdoor & Turf');
    assert.doesNotMatch(serialized, /<script>/);
    assert.match(serialized, /\\u003cscript>/);
  });

  it('validates lead submissions and handles Pages Function POST requests safely', async () => {
    const validLead = {
      siteId: 'oakridge-outdoor',
      name: 'Jordan Avery',
      phone: '(919) 555-0199',
      email: 'jordan@example.com',
      projectType: 'Paver Patio or Retaining Wall',
      propertySize: 'Medium Lot (1/4 to 1/2 Acre)',
      propertyAddress: '27609',
    };

    const parsed = parseLeadSubmission(validLead);
    assert.equal(parsed.success, true);
    if (!parsed.success) {
      assert.fail('Expected valid lead payload to pass');
    }

    const dispatch = buildLeadDispatchPayload(parsed.data, {
      recipientEmail: 'estimates@oakridgeoutdoor.example',
      subjectPrefix: '[Oakridge]',
    });
    assert.equal(
      dispatch.subject,
      '[Oakridge] Paver Patio or Retaining Wall — Jordan Avery'
    );

    const badRes = await onRequestPost({
      request: new Request('https://oakridgeoutdoor.example/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'J' }),
      }),
      env: { HALDEN_LEAD_RECIPIENT_EMAIL: 'estimates@oakridgeoutdoor.example' },
    });
    assert.equal(badRes.status, 400);

    const okRes = await onRequestPost({
      request: new Request('https://oakridgeoutdoor.example/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validLead),
      }),
      env: { HALDEN_LEAD_RECIPIENT_EMAIL: 'estimates@oakridgeoutdoor.example' },
    });
    assert.equal(okRes.status, 200);
    const body = (await okRes.json()) as { ok: boolean };
    assert.equal(body.ok, true);
  });
});
