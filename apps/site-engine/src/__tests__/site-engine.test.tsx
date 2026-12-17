import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadClientConfig, resolveClientId } from '../lib/client-config';
import { generateLandscapingClientConfig, isLandscapingIndustryConfig } from '@halden-studio/industries';
import {
  buildLocalBusinessJsonLd,
  buildPageMetadata,
  buildRobotsConfig,
  buildSiteMetadata,
  buildSitemapEntries,
  serializeJsonLd,
} from '../lib/seo';
import {
  buildLeadDispatchPayload,
  buildWhatsAppLeadUrl,
  parseLeadSubmission,
  parseLeadSubmissionForMode,
} from '../lib/lead-capture';
import {
  resolveConfiguredSiteRoutes,
  resolveMultiPageStaticParams,
  resolveSiteRouteBySlug,
} from '../lib/pages';
import { onRequestPost } from '../../functions/api/leads';
import { SiteShell } from '../components/shell/SiteShell';
import {
  resolveEnabledSections,
  SectionRenderer,
} from '../components/sections/SectionRenderer';
import { LeadEstimateSectionClient } from '../components/sections/LeadEstimateSectionClient';

describe('@halden-studio/site-engine', () => {
  it('loads and validates the reference oakridge-outdoor configuration via HALDEN_CLIENT_ID', () => {
    const config = loadClientConfig({
      env: { HALDEN_CLIENT_ID: 'oakridge-outdoor' },
    });

    assert.equal(config.business.id, 'oakridge-outdoor');
    assert.equal(config.business.industry, 'us-landscaping');
    assert.equal(config.website.primaryDomain, 'oakridgeoutdoor.example');
    assert.equal(isLandscapingIndustryConfig(config), true);
    if (isLandscapingIndustryConfig(config)) {
      assert.equal(config.industryConfig.services.offersDesignBuild, true);
    }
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

    const renderedSections = [...html.matchAll(/data-section-type="([^"]+)"/g)].map(
      (match) => match[1]
    );
    assert.deepEqual(renderedSections, [
      'hero',
      'trustSignals',
      'services',
      'seasonal',
      'gallery',
      'serviceAreas',
      'testimonials',
      'estimate',
    ]);

    assert.doesNotMatch(html, /estimates@oakridgeoutdoor\.example/);
    assert.doesNotMatch(html, /dispatch@oakridgeoutdoor\.example/);
    assert.doesNotMatch(html, /\[Oakridge Estimate\]/);
  });

  it('renders accessible estimate form fields and hidden honeypot input', () => {
    const config = loadClientConfig({ clientId: 'oakridge-outdoor' });
    const { leadRouting: _leadRouting, ...publicContact } = config.contact;
    const conversion = isLandscapingIndustryConfig(config)
      ? config.industryConfig.conversion
      : undefined;

    const html = renderToStaticMarkup(
      <LeadEstimateSectionClient
        siteId={config.business.id}
        contact={publicContact}
        conversion={conversion}
      />
    );

    assert.match(html, /for="hs-estimate-name"/);
    assert.match(html, /id="hs-estimate-name"/);
    assert.match(html, /name="companyWebsite"/);
    assert.match(html, /tabIndex="-1"/i);
    assert.match(html, /aria-hidden="true"/);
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

  it('validates lead submissions, enforces abuse guards, and handles Turnstile, webhook, and email adapter mocks', async () => {
    const rootFunctionDir = path.resolve(process.cwd(), '../../functions/api');
    assert.equal(
      fs.existsSync(path.join(rootFunctionDir, 'leads.js')),
      false,
      'Duplicate functions/api/leads.js must not exist alongside functions/api/leads.ts'
    );
    const rootFunctionSource = fs.readFileSync(
      path.join(rootFunctionDir, 'leads.ts'),
      'utf8'
    );
    assert.match(
      rootFunctionSource,
      /export\s*\{\s*onRequestPost\s*\}\s*from\s*'\.\.\/\.\.\/apps\/site-engine\/functions\/api\/leads'/
    );

    const validLead = {
      siteId: 'oakridge-outdoor',
      name: 'Jordan Avery',
      phone: '(919) 555-0199',
      email: 'jordan@example.com',
      projectType: 'Paver Patio or Retaining Wall',
      propertySize: 'Medium Lot (1/4 to 1/2 Acre)',
      propertyAddress: '27609',
    };

    const parsed = parseLeadSubmission({
      ...validLead,
      turnstileToken: 'tok-123',
      honeypot: '',
    });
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
    assert.equal('turnstileToken' in dispatch.lead, false);
    assert.equal('honeypot' in dispatch.lead, false);

    // 415 Unsupported Content-Type
    const badContentTypeRes = await onRequestPost({
      request: new Request('https://oakridgeoutdoor.example/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(validLead),
      }),
      env: { HALDEN_LEAD_RECIPIENT_EMAIL: 'estimates@oakridgeoutdoor.example' },
    });
    assert.equal(badContentTypeRes.status, 415);

    // 400 Invalid JSON syntax
    const invalidJsonRes = await onRequestPost({
      request: new Request('https://oakridgeoutdoor.example/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{ not-json',
      }),
      env: { HALDEN_LEAD_RECIPIENT_EMAIL: 'estimates@oakridgeoutdoor.example' },
    });
    assert.equal(invalidJsonRes.status, 400);

    // 413 Oversized payload
    const oversizedRes = await onRequestPost({
      request: new Request('https://oakridgeoutdoor.example/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...validLead, projectNotes: 'a'.repeat(35_000) }),
      }),
      env: { HALDEN_LEAD_RECIPIENT_EMAIL: 'estimates@oakridgeoutdoor.example' },
    });
    assert.equal(oversizedRes.status, 413);

    // 400 Schema validation failure
    const badRes = await onRequestPost({
      request: new Request('https://oakridgeoutdoor.example/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'J' }),
      }),
      env: { HALDEN_LEAD_RECIPIENT_EMAIL: 'estimates@oakridgeoutdoor.example' },
    });
    assert.equal(badRes.status, 400);

    // 400 Honeypot triggered
    const honeypotRes = await onRequestPost({
      request: new Request('https://oakridgeoutdoor.example/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...validLead, honeypot: 'https://spam.example' }),
      }),
      env: { HALDEN_LEAD_RECIPIENT_EMAIL: 'estimates@oakridgeoutdoor.example' },
    });
    assert.equal(honeypotRes.status, 400);

    // 403 Missing Turnstile token when secret is configured
    const missingTurnstileRes = await onRequestPost({
      request: new Request('https://oakridgeoutdoor.example/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validLead),
      }),
      env: {
        TURNSTILE_SECRET_KEY: 'test-secret',
        HALDEN_LEAD_RECIPIENT_EMAIL: 'estimates@oakridgeoutdoor.example',
      },
    });
    assert.equal(missingTurnstileRes.status, 403);

    // 503 Missing recipient email routing
    const missingRoutingRes = await onRequestPost({
      request: new Request('https://oakridgeoutdoor.example/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validLead),
      }),
      env: {},
    });
    assert.equal(missingRoutingRes.status, 503);

    // Default unconfigured email adapter without webhook
    const okRes = await onRequestPost({
      request: new Request('https://oakridgeoutdoor.example/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validLead),
      }),
      env: { HALDEN_LEAD_RECIPIENT_EMAIL: 'estimates@oakridgeoutdoor.example' },
    });
    assert.equal(okRes.status, 200);
    const okBody = (await okRes.json()) as {
      ok: boolean;
      deliveredVia: string[];
      emailStatus: string;
    };
    assert.equal(okBody.ok, true);
    assert.deepEqual(okBody.deliveredVia, ['validated']);
    assert.equal(okBody.emailStatus, 'unconfigured');

    // Mocked fetch scenarios for Turnstile + webhook
    const originalFetch = globalThis.fetch;
    try {
      const capturedCalls: Array<{ url: string; init?: RequestInit }> = [];

      // Scenario A: Turnstile pass + webhook pass
      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        capturedCalls.push({ url, init });
        if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
          return new Response(JSON.stringify({ success: true }), { status: 200 });
        }
        if (url === 'https://hooks.example.test/leads') {
          return new Response(JSON.stringify({ received: true }), { status: 202 });
        }
        throw new Error(`Unexpected fetch URL: ${url}`);
      }) as typeof fetch;

      const mockedSuccessRes = await onRequestPost({
        request: new Request('https://oakridgeoutdoor.example/api/leads', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'CF-Connecting-IP': '203.0.113.42',
          },
          body: JSON.stringify({
            ...validLead,
            turnstileToken: 'mock-turnstile-token',
          }),
        }),
        env: {
          TURNSTILE_SECRET_KEY: 'turnstile-secret',
          HALDEN_LEAD_RECIPIENT_EMAIL: 'estimates@oakridgeoutdoor.example',
          HALDEN_LEAD_CC_EMAILS: 'dispatch@oakridgeoutdoor.example',
          HALDEN_LEAD_SUBJECT_PREFIX: '[Oakridge Estimate]',
          HALDEN_LEAD_WEBHOOK_URL: 'https://hooks.example.test/leads',
        },
      });
      assert.equal(mockedSuccessRes.status, 200);
      const mockedSuccessBody = (await mockedSuccessRes.json()) as {
        ok: boolean;
        deliveredVia: string[];
        emailStatus: string;
        subject: string;
      };
      assert.equal(mockedSuccessBody.ok, true);
      assert.deepEqual(mockedSuccessBody.deliveredVia, ['webhook']);
      assert.equal(mockedSuccessBody.emailStatus, 'unconfigured');
      assert.equal(
        mockedSuccessBody.subject,
        '[Oakridge Estimate] Paver Patio or Retaining Wall — Jordan Avery'
      );

      assert.equal(capturedCalls.length, 2);
      const turnstileForm = new URLSearchParams(String(capturedCalls[0]?.init?.body));
      assert.equal(turnstileForm.get('secret'), 'turnstile-secret');
      assert.equal(turnstileForm.get('response'), 'mock-turnstile-token');
      assert.equal(turnstileForm.get('remoteip'), '203.0.113.42');

      const webhookBody = JSON.parse(String(capturedCalls[1]?.init?.body)) as {
        recipientEmail: string;
        ccEmails: string[];
        replyTo: string;
        lead: Record<string, unknown>;
      };
      assert.equal(webhookBody.recipientEmail, 'estimates@oakridgeoutdoor.example');
      assert.deepEqual(webhookBody.ccEmails, ['dispatch@oakridgeoutdoor.example']);
      assert.equal(webhookBody.replyTo, 'jordan@example.com');
      assert.equal('turnstileToken' in webhookBody.lead, false);

      // Scenario B: Turnstile failure returns 403
      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ success: false }), { status: 200 })) as typeof fetch;

      const failedTurnstileRes = await onRequestPost({
        request: new Request('https://oakridgeoutdoor.example/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...validLead, turnstileToken: 'bad-token' }),
        }),
        env: {
          TURNSTILE_SECRET_KEY: 'turnstile-secret',
          HALDEN_LEAD_RECIPIENT_EMAIL: 'estimates@oakridgeoutdoor.example',
        },
      });
      assert.equal(failedTurnstileRes.status, 403);

      // Scenario C: Turnstile network error returns 403
      globalThis.fetch = (async () => {
        throw new Error('Network unreachable');
      }) as typeof fetch;

      const erroredTurnstileRes = await onRequestPost({
        request: new Request('https://oakridgeoutdoor.example/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...validLead, turnstileToken: 'tok' }),
        }),
        env: {
          TURNSTILE_SECRET_KEY: 'turnstile-secret',
          HALDEN_LEAD_RECIPIENT_EMAIL: 'estimates@oakridgeoutdoor.example',
        },
      });
      assert.equal(erroredTurnstileRes.status, 403);

      // Scenario D: Upstream webhook error returns 502
      globalThis.fetch = (async () =>
        new Response('Bad Gateway', { status: 500 })) as typeof fetch;

      const failedWebhookRes = await onRequestPost({
        request: new Request('https://oakridgeoutdoor.example/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(validLead),
        }),
        env: {
          HALDEN_LEAD_RECIPIENT_EMAIL: 'estimates@oakridgeoutdoor.example',
          HALDEN_LEAD_WEBHOOK_URL: 'https://hooks.example.test/leads',
        },
      });
      assert.equal(failedWebhookRes.status, 502);

      // Scenario E: Custom emailAdapter injection reports sent email delivery
      const customEmailRes = await onRequestPost({
        request: new Request('https://oakridgeoutdoor.example/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(validLead),
        }),
        env: { HALDEN_LEAD_RECIPIENT_EMAIL: 'estimates@oakridgeoutdoor.example' },
        emailAdapter: {
          async sendLeadEmail(payload) {
            assert.equal(payload.recipientEmail, 'estimates@oakridgeoutdoor.example');
            return { status: 'sent', provider: 'mock-mailer' };
          },
        },
      });
      assert.equal(customEmailRes.status, 200);
      const customEmailBody = (await customEmailRes.json()) as {
        ok: boolean;
        deliveredVia: string[];
        emailStatus: string;
      };
      assert.deepEqual(customEmailBody.deliveredVia, ['email']);
      assert.equal(customEmailBody.emailStatus, 'sent');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('handles WhatsApp lead capture, optional email, safe configured WhatsApp URL encoding, and manual lead mode', () => {
    const waValidation = parseLeadSubmissionForMode(
      {
        siteId: 'blue-ridge-lawns',
        name: 'Taylor Brooks',
        phone: '(828) 555-0144',
        email: '',
        projectType: 'Lawn Care & Mowing',
        propertySize: 'Standard Lot (Under 1/4 Acre)',
        propertyAddress: '28801',
        projectNotes: 'Front & backyard weekly cut + edging?',
      },
      'whatsapp'
    );
    assert.equal(waValidation.success, true);
    if (!waValidation.success) assert.fail('Expected WhatsApp lead without email to pass');
    assert.equal(waValidation.data.email, undefined);

    const emailValidation = parseLeadSubmissionForMode(
      {
        name: 'Taylor Brooks',
        phone: '(828) 555-0144',
        email: '',
        projectType: 'Lawn Care & Mowing',
        propertySize: 'Standard Lot (Under 1/4 Acre)',
      },
      'email'
    );
    assert.equal(emailValidation.success, false);

    const waUrl = buildWhatsAppLeadUrl({
      whatsappNumber: '+1 (828) 555-0190',
      businessName: 'Blue Ridge Lawns',
      lead: waValidation.data,
    });
    assert.ok(waUrl.startsWith('https://wa.me/18285550190?text='));
    const parsedUrl = new URL(waUrl);
    const decodedText = parsedUrl.searchParams.get('text') ?? '';
    assert.match(decodedText, /Blue Ridge Lawns/);
    assert.match(decodedText, /Taylor Brooks/);
    assert.match(decodedText, /Front & backyard weekly cut \+ edging\?/);

    assert.throws(
      () =>
        buildWhatsAppLeadUrl({
          whatsappNumber: undefined,
          businessName: 'Blue Ridge Lawns',
          lead: waValidation.data,
        }),
      /WhatsApp lead number is not configured/
    );

    const config = generateLandscapingClientConfig({
      clientId: 'blue-ridge-lawns',
      businessName: 'Blue Ridge Lawns',
      description: 'Residential lawn care and outdoor maintenance in Asheville.',
      primaryDomain: 'blueridgelawns.example',
      phone: '(828) 555-0190',
      email: 'hello@blueridgelawns.example',
      address: { city: 'Asheville', state: 'NC', postalCode: '28801' },
      leadHandling: {
        mode: 'whatsapp',
        whatsappNumber: '+1 (828) 555-0190',
      },
      serviceAreas: [{ id: 'asheville', name: 'Asheville', isPrimary: true }],
    });

    const { leadRouting: _lr, ...publicContact } = config.contact;
    const waHtml = renderToStaticMarkup(
      <LeadEstimateSectionClient
        siteId={config.business.id}
        businessName={config.business.displayName}
        contact={publicContact}
        conversion={config.industryConfig.conversion}
      />
    );
    assert.match(waHtml, /Prepare WhatsApp Message/);
    assert.match(waHtml, /https:\/\/wa\.me\/18285550190/);
    assert.match(waHtml, /\(Optional\)/);

    const manualHtml = renderToStaticMarkup(
      <LeadEstimateSectionClient
        siteId={config.business.id}
        businessName={config.business.displayName}
        contact={{
          ...publicContact,
          leadHandling: {
            mode: 'manual',
            manualInstructions: 'Call our dispatch line directly between 8 AM and 5 PM.',
          },
        }}
        conversion={config.industryConfig.conversion}
      />
    );
    assert.match(manualHtml, /Direct Estimate Scheduling/);
    assert.match(manualHtml, /Call our dispatch line directly between 8 AM and 5 PM/);
  });

  it('resolves multi-page static routes, excludes disabled pages, and builds per-page metadata and sitemap', () => {
    const multiConfig = generateLandscapingClientConfig({
      clientId: 'summit-turf',
      businessName: 'Summit Turf & Stone',
      description: 'Lawn care, patios, and yard drainage across Knoxville, TN.',
      primaryDomain: 'summitturf.example',
      phone: '(865) 555-0133',
      email: 'hello@summitturf.example',
      address: { city: 'Knoxville', state: 'TN', postalCode: '37902' },
      leadHandling: {
        mode: 'both',
        whatsappNumber: '+1 (865) 555-0133',
      },
      serviceAreas: [{ id: 'knoxville', name: 'Knoxville', stateOrRegion: 'TN', isPrimary: true }],
      about: {
        story: 'Summit Turf & Stone has served Greater Knoxville homeowners with reliable crews since 2018.',
      },
      structureMode: 'multi-page',
      enabledPages: ['home', 'about', 'services', 'contact', 'estimate'],
      generateServiceDetailPages: true,
    });

    const routes = resolveConfiguredSiteRoutes(multiConfig);
    const routePaths = routes.map((r) => r.path);
    assert.ok(routePaths.includes('/'));
    assert.ok(routePaths.includes('/about'));
    assert.ok(routePaths.includes('/services'));
    assert.ok(routePaths.includes('/contact'));
    assert.ok(routePaths.includes('/estimate'));
    assert.ok(routePaths.includes('/services/lawn-maintenance'));
    assert.equal(routePaths.includes('/projects'), false);
    assert.equal(routePaths.includes('/reviews'), false);

    const staticParams = resolveMultiPageStaticParams(multiConfig);
    assert.ok(staticParams.some((p) => p.slug.length === 0));
    assert.ok(staticParams.some((p) => p.slug.join('/') === 'services/lawn-maintenance'));

    const serviceRoute = resolveSiteRouteBySlug(multiConfig, ['services', 'lawn-maintenance']);
    assert.equal(serviceRoute?.kind, 'service-detail');

    const aboutMeta = buildPageMetadata(multiConfig, {
      path: '/about',
      title: 'About Summit Turf & Stone',
      description: 'Our story and crew standards.',
    });
    assert.equal(aboutMeta.alternates?.canonical, '/about');

    const sitemap = buildSitemapEntries(multiConfig);
    const urls = sitemap.map((entry) => entry.url);
    assert.ok(urls.includes('https://summitturf.example'));
    assert.ok(urls.includes('https://summitturf.example/about'));
    assert.ok(urls.includes('https://summitturf.example/services/lawn-maintenance'));
    assert.equal(urls.includes('https://summitturf.example/projects'), false);
  });

  it('renders uploaded client images across header, hero, services, gallery, about, and OpenGraph metadata', () => {
    const configWithAssets = generateLandscapingClientConfig({
      clientId: 'evergreen-craft',
      businessName: 'Evergreen Craft Landscaping',
      description: 'Full-service residential lawn care and hardscaping across Portland.',
      primaryDomain: 'evergreencraft.example',
      phone: '(503) 555-0166',
      email: 'hello@evergreencraft.example',
      address: { city: 'Portland', state: 'OR', postalCode: '97205' },
      leadHandling: { mode: 'whatsapp', whatsappNumber: '+15035550166' },
      logo: {
        src: '/images/evergreen-craft/logo/brand.svg',
        alt: 'Evergreen Craft logo',
        width: 240,
        height: 60,
      },
      hero: {
        backgroundImage: {
          src: '/images/evergreen-craft/hero/yard.png',
          alt: 'Evergreen Craft backyard',
          width: 1600,
          height: 1000,
        },
      },
      about: {
        story: 'Evergreen Craft Landscaping designs and maintains Pacific Northwest outdoor spaces.',
        teamPhotos: [
          {
            src: '/images/evergreen-craft/team/crew.jpg',
            alt: 'Evergreen Craft crew',
            width: 800,
            height: 560,
          },
        ],
      },
      services: [
        {
          id: 'turf-care',
          title: 'Turf Care & Mowing',
          shortDescription: 'Weekly turf mowing, edging, and seasonal fertilization.',
          image: {
            src: '/images/evergreen-craft/service/mowing.webp',
            alt: 'Freshly mowed lawn',
            width: 1200,
            height: 800,
          },
        },
      ],
      gallery: [
        {
          id: 'proj-1',
          title: 'Cedar Deck & Stone Path',
          image: {
            src: '/images/evergreen-craft/gallery/patio.jpg',
            alt: 'Completed cedar and stone walkway',
            width: 1200,
            height: 800,
          },
        },
      ],
      seo: {
        openGraphImage: {
          src: '/images/evergreen-craft/og/share.png',
          alt: 'Evergreen Craft social preview',
          width: 1200,
          height: 630,
        },
      },
      serviceAreas: [{ id: 'portland', name: 'Portland', stateOrRegion: 'OR', isPrimary: true }],
      features: { enableLeadForm: true, enableGallery: true, enableTestimonials: false },
      structureMode: 'single-page',
    });

    const html = renderToStaticMarkup(
      <SiteShell config={configWithAssets}>
        <SectionRenderer config={configWithAssets} />
      </SiteShell>
    );

    assert.match(html, /src="\/images\/evergreen-craft\/logo\/brand\.svg"/);
    assert.match(html, /src="\/images\/evergreen-craft\/hero\/yard\.png"/);
    assert.match(html, /src="\/images\/evergreen-craft\/team\/crew\.jpg"/);
    assert.match(html, /src="\/images\/evergreen-craft\/service\/mowing\.webp"/);
    assert.match(html, /src="\/images\/evergreen-craft\/gallery\/patio\.jpg"/);

    const metadata = buildSiteMetadata(configWithAssets);
    const ogImages = metadata.openGraph?.images as Array<{ url: string }> | undefined;
    assert.equal(
      ogImages?.[0]?.url,
      'https://evergreencraft.example/images/evergreen-craft/og/share.png'
    );
  });

  it('loads, routes, builds SEO JSON-LD, and renders non-landscaping and web-application configurations', async () => {
    const { generateGeneralClientConfig } = await import('@halden-studio/industries');
    const appConfig = generateGeneralClientConfig({
      clientId: 'apex-build-portal',
      projectType: 'web-application',
      businessName: 'Apex Build & Project Portal',
      industry: 'construction',
      niche: 'Commercial Tenant Improvements',
      businessModel: 'General Contracting + Client Portal',
      description: 'Commercial renovations, estimating, and client project milestone tracking.',
      primaryDomain: 'apexbuild.example',
      phone: '(602) 555-0129',
      email: 'projects@apexbuild.example',
      address: { city: 'Phoenix', state: 'AZ', postalCode: '85004' },
      structureMode: 'multi-page',
      enabledPages: ['home', 'services', 'pricing', 'faq', 'app', 'contact', 'estimate'],
      appSpec: {
        appTitle: 'Apex Client Milestones App',
        selectedModules: ['customer-portal', 'dashboard', 'data-management'],
      },
      customBlocks: [
        {
          id: 'blk-safety',
          title: 'OSHA-30 Certified Field Supervision',
          body: 'Daily site logs and inspection photos shared with building owners.',
          layout: 'text',
        },
      ],
      stats: [{ id: 'st-sqft', value: '1.2M', label: 'Sq Ft Delivered' }],
    });

    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'halden-general-site-'));
    try {
      const clientDir = path.join(tempRoot, 'apex-build-portal');
      fs.mkdirSync(clientDir, { recursive: true });
      fs.writeFileSync(path.join(clientDir, 'client.config.json'), JSON.stringify(appConfig));

      const loaded = loadClientConfig({ clientId: 'apex-build-portal', clientsDir: tempRoot });
      assert.equal(loaded.business.industry, 'construction');
      assert.equal(loaded.business.projectType, 'web-application');

      const routes = resolveConfiguredSiteRoutes(loaded).map((r) => r.path);
      assert.ok(routes.includes('/pricing'));
      assert.ok(routes.includes('/faq'));
      assert.ok(routes.includes('/app'));

      const appRoute = resolveSiteRouteBySlug(loaded, ['app']);
      assert.equal(appRoute?.kind, 'page');

      const jsonLd = buildLocalBusinessJsonLd(loaded);
      assert.equal(jsonLd['@type'], 'GeneralContractor');

      const html = renderToStaticMarkup(
        <SiteShell config={loaded}>
          <SectionRenderer config={loaded} />
        </SiteShell>
      );
      assert.match(html, /Apex Build &amp; Project Portal/);
      assert.match(html, /Apex Client Milestones App/);
      assert.match(html, /OSHA-30 Certified Field Supervision/);
      assert.match(html, /1\.2M/);
      assert.match(html, /data-section-type="appBlueprint"/);
      assert.match(html, /data-section-type="pricing"/);
      assert.match(html, /data-section-type="faq"/);
      assert.match(html, /data-section-type="customBlocks"/);
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  });
});
