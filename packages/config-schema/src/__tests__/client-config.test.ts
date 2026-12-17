import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import type { ClientConfig, WebsitePageConfig } from '@halden-studio/shared-types';
import {
  commonClientConfigSchema,
  createIndustryClientConfigSchema,
  parseClientConfig,
  validateClientConfig,
} from '../index.js';

function createValidBaseConfig() {
  return {
    schemaVersion: '1.0' as const,
    business: {
      id: 'northstar-home-care',
      legalName: 'Northstar Home Care LLC',
      displayName: 'Northstar Home Care',
      industry: 'home-maintenance',
      tagline: 'Reliable residential service across the metro.',
      description:
        'Full-service residential maintenance and seasonal property care for homeowners.',
      establishedYear: 2016,
      licenseNumber: 'LIC-482910',
      logo: {
        src: '/images/northstar-logo.svg',
        alt: 'Northstar Home Care logo',
        width: 240,
        height: 60,
      },
    },
    branding: {
      colors: {
        primary: '#1B4332',
        secondary: '#2D6A4F',
        accent: '#D97706',
        background: '#FFFFFF',
        surface: '#F8FAFC',
        text: '#0F172A',
        mutedText: '#475569',
      },
      typography: {
        headingFont: 'Plus Jakarta Sans',
        bodyFont: 'Inter',
        scale: 'standard' as const,
      },
      borderRadius: 'md' as const,
      colorMode: 'light' as const,
    },
    contact: {
      phone: '(512) 555-0148',
      email: 'hello@northstarhomecare.example',
      address: {
        street: '410 Congress Ave',
        city: 'Austin',
        state: 'TX',
        postalCode: '78701',
        country: 'US',
      },
      hours: [
        { day: 'monday' as const, open: '08:00', close: '17:30', closed: false },
        { day: 'sunday' as const, closed: true },
      ],
      socialLinks: [
        {
          platform: 'google',
          url: 'https://maps.google.com/?q=northstar-home-care',
          label: 'Google Business Profile',
        },
      ],
      leadRouting: {
        recipientEmail: 'leads@northstarhomecare.example',
        ccEmails: ['dispatch@northstarhomecare.example'],
        subjectPrefix: '[Website Lead]',
      },
    },
    services: [
      {
        id: 'seasonal-inspection',
        title: 'Seasonal Inspection',
        shortDescription: 'Comprehensive exterior and interior checklist for every season.',
        featured: true,
        priceSummary: 'Starting at $149',
        highlights: ['40-point checklist', 'Photo summary report'],
        cta: { label: 'Book Inspection', href: '#estimate' },
      },
      {
        id: 'preventative-repair',
        title: 'Preventative Repair',
        shortDescription: 'Timely general repairs to keep residential systems running smoothly.',
        featured: false,
      },
    ],
    serviceAreas: [
      {
        id: 'austin-central',
        name: 'Central Austin',
        stateOrRegion: 'TX',
        postalCodes: ['78701', '78702', '78704'],
        isPrimary: true,
      },
    ],
    testimonials: [
      {
        id: 'review-elena-m',
        authorName: 'Elena M.',
        authorLocation: 'Austin, TX',
        quote: 'Prompt communication, clear pricing, and spotless workmanship from start to finish.',
        rating: 5,
        source: 'Google',
        serviceTitle: 'Seasonal Inspection',
        featured: true,
      },
    ],
    gallery: [
      {
        id: 'project-westlake-exterior',
        title: 'Westlake Exterior Refresh',
        image: {
          src: 'https://cdn.example.com/projects/westlake-after.jpg',
          alt: 'Completed exterior maintenance project in Westlake',
          width: 1200,
          height: 800,
        },
        beforeImage: {
          src: 'https://cdn.example.com/projects/westlake-before.jpg',
          alt: 'Exterior condition prior to maintenance',
        },
        featured: true,
      },
    ],
    seo: {
      defaultTitle: 'Northstar Home Care | Trusted Residential Maintenance in Austin, TX',
      titleTemplate: '%s | Northstar Home Care',
      defaultDescription:
        'Dependable residential maintenance, seasonal inspections, and preventative home repairs in Austin, Texas.',
      canonicalBaseUrl: 'https://northstarhomecare.example',
      keywords: ['home maintenance austin', 'residential repair'],
      robots: { index: true, follow: true },
      schemaOrgType: 'HomeAndConstructionBusiness',
    },
    website: {
      siteId: 'northstar-home-care',
      primaryDomain: 'northstarhomecare.example',
      additionalDomains: ['www.northstarhomecare.example'],
      locale: 'en-US',
      navigation: {
        items: [
          { label: 'Services', href: '/services' },
          { label: 'Service Areas', href: '/areas' },
          { label: 'Contact', href: '/contact' },
        ],
        primaryCta: { label: 'Request Estimate', href: '#estimate' },
      },
      sections: {
        hero: {
          headline: 'Reliable Home Care Without the Guesswork',
          subheadline: 'Licensed technicians serving Greater Austin homeowners.',
          primaryCta: { label: 'Get Free Quote', href: '#estimate' },
          secondaryCta: { label: 'View Services', href: '/services' },
        },
        enabledSections: ['hero', 'services', 'serviceAreas', 'testimonials', 'gallery'],
      },
      footer: {
        copyrightName: 'Northstar Home Care LLC',
        legalLinks: [{ label: 'Privacy Policy', href: '/privacy' }],
        showServiceAreas: true,
      },
      features: {
        enableLeadForm: true,
        enableTestimonials: true,
        enableGallery: true,
      },
    },
  };
}

describe('@halden-studio/config-schema', () => {
  it('validates a complete common client configuration and matches ClientConfig type', () => {
    const input = createValidBaseConfig();
    const result = validateClientConfig(input);

    assert.equal(result.success, true);
    assert.equal(result.issues.length, 0);
    if (!result.success) {
      assert.fail('Expected valid base config to pass validation');
    }

    // Runtime & compile-time alignment check with @halden-studio/shared-types
    const typedConfig: ClientConfig = result.data;
    assert.equal(typedConfig.business.displayName, 'Northstar Home Care');
    assert.equal(typedConfig.services.length, 2);
    assert.equal(typedConfig.website.primaryDomain, 'northstarhomecare.example');
  });

  it('applies sensible defaults for minimal valid configurations', () => {
    const base = createValidBaseConfig();
    const minimalInput = {
      business: {
        id: base.business.id,
        legalName: base.business.legalName,
        displayName: base.business.displayName,
        industry: 'general-services',
        description: base.business.description,
      },
      branding: {
        colors: base.branding.colors,
      },
      contact: {
        phone: base.contact.phone,
        email: base.contact.email,
        leadRouting: {
          recipientEmail: base.contact.leadRouting.recipientEmail,
        },
      },
      services: [
        {
          id: 'core-service',
          title: 'Core Service',
          shortDescription: 'Standard residential service package for local homeowners.',
        },
      ],
      serviceAreas: [
        {
          id: 'metro-area',
          name: 'Metro Area',
        },
      ],
      seo: {
        defaultTitle: base.seo.defaultTitle,
        defaultDescription: base.seo.defaultDescription,
        canonicalBaseUrl: base.seo.canonicalBaseUrl,
      },
      website: {
        siteId: base.website.siteId,
        primaryDomain: base.website.primaryDomain,
        navigation: {
          items: [{ label: 'Home', href: '/' }],
        },
        sections: {},
      },
    };

    const parsed = parseClientConfig(minimalInput);
    assert.equal(parsed.schemaVersion, '1.0');
    assert.equal(parsed.branding.colorMode, 'light');
    assert.deepEqual(parsed.testimonials, []);
    assert.deepEqual(parsed.gallery, []);
    assert.equal(parsed.seo.schemaOrgType, 'LocalBusiness');
    assert.equal(parsed.website.features.enableLeadForm, true);
  });

  it('rejects invalid branding colors, slugs, contact info, and domains', () => {
    const invalid = createValidBaseConfig();
    invalid.business.id = 'Invalid Slug!';
    invalid.branding.colors.primary = 'green';
    invalid.contact.email = 'not-an-email';
    invalid.contact.phone = '123';
    invalid.website.primaryDomain = 'https://invalid-domain.com/path';

    const result = validateClientConfig(invalid);
    assert.equal(result.success, false);
    if (!result.success) {
      const paths = result.issues.map((issue) => issue.path);
      assert.ok(paths.includes('business.id'));
      assert.ok(paths.includes('branding.colors.primary'));
      assert.ok(paths.includes('contact.email'));
      assert.ok(paths.includes('contact.phone'));
      assert.ok(paths.includes('website.primaryDomain'));
    }

    assert.throws(() => parseClientConfig(invalid), /Invalid Halden Studio client configuration/);
  });

  it('rejects empty services, duplicate service IDs, invalid hours, and out-of-range ratings', () => {
    const invalid = createValidBaseConfig();
    invalid.contact.hours = [
      { day: 'monday' as const, closed: false } as unknown as (typeof invalid.contact.hours)[number],
    ];
    invalid.services.push({ ...invalid.services[0]! });
    invalid.testimonials[0]!.rating = 6;

    const result = validateClientConfig(invalid);
    assert.equal(result.success, false);
    if (!result.success) {
      const paths = result.issues.map((issue) => issue.path);
      assert.ok(paths.includes('contact.hours.0.open'));
      assert.ok(paths.includes('services.2.id'));
      assert.ok(paths.includes('testimonials.0.rating'));
    }

    const emptyServices = createValidBaseConfig();
    emptyServices.services = [];
    const emptyRes = commonClientConfigSchema.safeParse(emptyServices);
    assert.equal(emptyRes.success, false);
  });

  it('supports industry-specific schema extension without polluting common schema', () => {
    const plumbingIndustrySchema = z.object({
      emergency24Hour: z.boolean(),
      pipeMaterialsSupported: z.array(z.string().min(1)).min(1),
    });

    const plumbingClientSchema = createIndustryClientConfigSchema(
      'plumbing',
      plumbingIndustrySchema
    );

    const validPlumbingClient = {
      ...createValidBaseConfig(),
      business: {
        ...createValidBaseConfig().business,
        industry: 'plumbing' as const,
      },
      industryConfig: {
        emergency24Hour: true,
        pipeMaterialsSupported: ['copper', 'pex'],
      },
    };

    const validRes = plumbingClientSchema.safeParse(validPlumbingClient);
    assert.equal(validRes.success, true);

    const wrongIndustry = {
      ...validPlumbingClient,
      business: {
        ...validPlumbingClient.business,
        industry: 'electrical',
      },
    };
    const invalidRes = plumbingClientSchema.safeParse(wrongIndustry);
    assert.equal(invalidRes.success, false);
  });

  it('validates leadHandling WhatsApp requirements and multi-page structure uniqueness', () => {
    const whatsappMissingPhone = createValidBaseConfig();
    whatsappMissingPhone.contact = {
      ...whatsappMissingPhone.contact,
      leadHandling: { mode: 'whatsapp' },
    } as typeof whatsappMissingPhone.contact & { leadHandling: unknown };

    const missingWaRes = validateClientConfig(whatsappMissingPhone);
    assert.equal(missingWaRes.success, false);
    if (!missingWaRes.success) {
      assert.ok(
        missingWaRes.issues.some((i) => i.path === 'contact.leadHandling.whatsappNumber')
      );
    }

    const validWhatsappAndMultiPage = createValidBaseConfig();
    const withStructure = {
      ...validWhatsappAndMultiPage,
      contact: {
        ...validWhatsappAndMultiPage.contact,
        leadHandling: {
          mode: 'whatsapp' as const,
          whatsappNumber: '+1 (512) 555-0199',
          whatsappPrefillIntro: 'Estimate request from Northstar website:',
        },
      },
      website: {
        ...validWhatsappAndMultiPage.website,
        structure: {
          mode: 'multi-page' as const,
          generateServiceDetailPages: true,
          pages: [
            {
              key: 'home',
              path: '/',
              navLabel: 'Home',
              title: 'Home',
              enabled: true,
            },
            {
              key: 'services',
              path: '/services',
              navLabel: 'Services',
              title: 'Services',
              enabled: true,
            },
          ] as WebsitePageConfig[],
        },
      },
    };
    const okRes = validateClientConfig(withStructure);
    assert.equal(okRes.success, true);

    const dupPaths = structuredClone(withStructure);
    dupPaths.website.structure.pages.push({
      key: 'about' as const,
      path: '/services',
      navLabel: 'About',
      title: 'About',
      enabled: true,
    });
    const dupRes = validateClientConfig(dupPaths);
    assert.equal(dupRes.success, false);
  });

  it('supports online/remote businesses (empty serviceAreas, no address), pricing, FAQ, stats, customBlocks, custom pages, and applicationSpec', () => {
    const base = createValidBaseConfig();
    const digitalAppConfig = {
      ...base,
      business: {
        ...base.business,
        id: 'acme-logistics-portal',
        displayName: 'Acme Fleet Portal',
        legalName: 'Acme Logistics Tech Inc.',
        industry: 'logistics',
        projectType: 'web-application' as const,
        industryLabel: 'Fleet & Dispatch Software',
        niche: 'Regional cold-chain delivery',
        businessModel: 'B2B SaaS Subscription',
      },
      contact: {
        phone: base.contact.phone,
        email: base.contact.email,
        leadRouting: base.contact.leadRouting,
      },
      serviceAreas: [],
      website: {
        ...base.website,
        siteId: 'acme-logistics-portal',
        primaryDomain: 'acmefleet.example',
        structure: {
          mode: 'multi-page' as const,
          generateServiceDetailPages: true,
          pages: [
            {
              key: 'home',
              path: '/',
              navLabel: 'Overview',
              title: 'Overview',
              enabled: true,
              sections: ['hero', 'stats', 'appBlueprint', 'pricing'],
            },
            {
              key: 'app',
              path: '/app',
              navLabel: 'App Preview',
              title: 'App Preview',
              enabled: true,
              sections: ['appBlueprint', 'estimate'],
            },
            {
              key: 'custom-compliance',
              path: '/compliance',
              navLabel: 'Compliance',
              title: 'Cold-Chain Compliance',
              enabled: true,
              sections: ['customBlocks', 'faq'],
            },
          ],
        },
        sections: {
          ...base.website.sections,
          stats: {
            sectionTitle: 'Operational Metrics',
            items: [{ id: 's1', value: '99.4%', label: 'On-time handoff', note: 'Preview benchmark' }],
          },
          pricing: {
            sectionTitle: 'Plans',
            tiers: [
              {
                id: 'starter-tier',
                name: 'Starter Fleet',
                price: '$199',
                billingPeriod: 'per month',
                features: ['Up to 15 drivers', 'Dispatch board UI'],
                highlighted: true,
              },
            ],
          },
          faq: {
            sectionTitle: 'Common Questions',
            items: [
              {
                id: 'faq-1',
                question: 'Is live GPS tracking active in this preview?',
                answer: 'Backend APIs and telematics feeds are connected during Phase 2 integration.',
              },
            ],
          },
          customBlocks: [
            {
              id: 'block-1',
              title: 'Cold-Chain Manifest Workflow',
              subtitle: 'Architecture',
              body: 'Custom content block describing manifest sign-off and exception alerts.',
              layout: 'text' as const,
              bulletPoints: ['Chain-of-custody logs', 'Driver handoff checklist'],
              cta: { label: 'Book Demo', href: '#estimate' },
            },
          ],
          enabledSections: ['hero', 'stats', 'appBlueprint', 'pricing', 'customBlocks', 'faq', 'estimate'],
        },
      },
      applicationSpec: {
        appTitle: 'Acme Dispatch Workspace',
        appSummary: 'Interactive static prototype for dispatch operators and fleet managers.',
        primaryRoles: ['Dispatcher', 'Fleet Manager'],
        modules: [
          {
            id: 'dashboard',
            kind: 'dashboard' as const,
            name: 'Operations Dashboard',
            description: 'Live status overview prototype.',
            routePath: '/app',
            userRoles: ['Dispatcher', 'Fleet Manager'],
            implementationStatus: 'static-ui-preview' as const,
            requiresBackend: true,
            requiresDatabase: true,
            requiresAuth: true,
            requiresEmail: false,
            previewMetrics: [{ label: 'Active Routes', value: '14' }],
          },
        ],
        integrationRequirements: {
          backend: 'Requires API server',
          database: 'Not provisioned',
          authentication: 'External auth required',
          emailDelivery: 'SMTP/API required',
        },
      },
    };

    const result = validateClientConfig(digitalAppConfig);
    assert.equal(result.success, true, result.issues.map((i) => `${i.path}: ${i.message}`).join('; '));
    if (result.success) {
      assert.equal(result.data.business.projectType, 'web-application');
      assert.equal(result.data.serviceAreas.length, 0);
      assert.equal(result.data.contact.address, undefined);
      assert.equal(result.data.applicationSpec?.modules.length, 1);
      assert.equal(result.data.website.sections.pricing?.tiers.length, 1);
      assert.equal(result.data.website.sections.customBlocks?.length, 1);
    }
  });
});
