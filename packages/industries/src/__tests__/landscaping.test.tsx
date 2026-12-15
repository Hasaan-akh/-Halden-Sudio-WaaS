import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@halden-studio/core';
import type { ClientConfig } from '@halden-studio/shared-types';
import {
  DEFAULT_LANDSCAPING_INDUSTRY_CONFIG,
  DEFAULT_LANDSCAPING_SEASONAL_HIGHLIGHTS,
  LandscapingAboutSection,
  LandscapingContactSection,
  LandscapingEstimateSection,
  LandscapingGallerySection,
  LandscapingHeroSection,
  LandscapingSeasonalSection,
  LandscapingServiceAreasSection,
  LandscapingServiceDetailSection,
  LandscapingServicesSection,
  LandscapingTestimonialsSection,
  LandscapingTrustBarSection,
  US_LANDSCAPING_INDUSTRY_ID,
  createDefaultLandscapingHero,
  createDefaultLandscapingIndustryConfig,
  createDefaultLandscapingServiceCatalog,
  createLandscapingSeoDefaults,
  generateLandscapingClientConfig,
  landscapingIndustryConfigSchema,
  parseLandscapingClientConfig,
  resolveLandscapingSeoTitle,
  validateLandscapingClientConfig,
  validateLandscapingOnboardingInput,
  type LandscapingClientConfigInput,
  type LandscapingIndustryConfig,
} from '../index.js';

function createSampleLandscapingConfig(): LandscapingClientConfigInput {
  const seo = createLandscapingSeoDefaults({
    businessName: 'Oakridge Outdoor & Turf',
    city: 'Raleigh',
    state: 'NC',
    primaryDomain: 'oakridgeoutdoor.example',
  });

  const hero = createDefaultLandscapingHero({
    businessName: 'Oakridge Outdoor & Turf',
    city: 'Raleigh',
    state: 'NC',
  });

  return {
    schemaVersion: '1.0',
    business: {
      id: 'oakridge-outdoor',
      legalName: 'Oakridge Outdoor & Turf LLC',
      displayName: 'Oakridge Outdoor & Turf',
      industry: US_LANDSCAPING_INDUSTRY_ID,
      tagline: 'Residential Lawn Care & Custom Stonework',
      description:
        'Full-service lawn care, seasonal maintenance, drainage solutions, and paver patios in the Triangle area.',
      establishedYear: 2014,
      licenseNumber: 'NC-LSC-2094',
    },
    branding: {
      colors: {
        primary: '#1b4332',
        secondary: '#2d6a4f',
        accent: '#d97706',
        background: '#ffffff',
        surface: '#f8fafc',
        text: '#0f172a',
        mutedText: '#475569',
      },
      typography: {
        scale: 'standard',
      },
      borderRadius: 'md',
      colorMode: 'light',
    },
    contact: {
      phone: '(919) 555-0182',
      email: 'hello@oakridgeoutdoor.example',
      address: {
        street: '842 Glenwood Ave',
        city: 'Raleigh',
        state: 'NC',
        postalCode: '27605',
        country: 'US',
      },
      hours: [
        { day: 'monday', open: '07:30', close: '17:30', closed: false },
        { day: 'saturday', open: '08:00', close: '13:00', closed: false },
        { day: 'sunday', closed: true },
      ],
      leadRouting: {
        recipientEmail: 'estimates@oakridgeoutdoor.example',
        ccEmails: ['office@oakridgeoutdoor.example'],
        subjectPrefix: '[Raleigh Estimate]',
      },
    },
    services: createDefaultLandscapingServiceCatalog(),
    serviceAreas: [
      {
        id: 'raleigh-metro',
        name: 'Raleigh',
        stateOrRegion: 'NC',
        postalCodes: ['27601', '27605', '27609'],
        isPrimary: true,
        description: 'Weekly lawn maintenance and design-build crews.',
      },
      {
        id: 'cary-apex',
        name: 'Cary & Apex',
        stateOrRegion: 'NC',
        postalCodes: ['27511', '27502'],
        isPrimary: false,
      },
    ],
    testimonials: [
      {
        id: 'review-marcus-t',
        authorName: 'Marcus T.',
        authorLocation: 'Raleigh, NC',
        quote:
          'They regraded our backyard slope and built a stone patio that solved standing water right away.',
        rating: 5,
        source: 'Google',
        serviceTitle: 'Hardscaping & Paver Patios',
        featured: true,
      },
    ],
    gallery: [
      {
        id: 'project-north-hills-patio',
        title: 'North Hills Flagstone Patio & Drainage',
        description: 'Regraded yard with French drain and natural stone gathering patio.',
        category: 'Hardscaping',
        featured: true,
        image: {
          src: 'https://cdn.example.com/landscaping/patio-after.jpg',
          alt: 'Completed flagstone patio with landscaped planting beds',
          width: 1200,
          height: 800,
        },
        beforeImage: {
          src: 'https://cdn.example.com/landscaping/patio-before.jpg',
          alt: 'Uneven backyard turf with drainage runoff before renovation',
          width: 1200,
          height: 800,
        },
      },
    ],
    seo,
    website: {
      siteId: 'oakridge-outdoor',
      primaryDomain: 'oakridgeoutdoor.example',
      navigation: {
        items: [
          { label: 'Services', href: '#services' },
          { label: 'Projects', href: '#gallery' },
          { label: 'Service Areas', href: '#service-areas' },
          { label: 'Reviews', href: '#testimonials' },
        ],
        primaryCta: { label: 'Free Estimate', href: '#estimate' },
      },
      sections: {
        hero,
        enabledSections: [
          'hero',
          'trustSignals',
          'services',
          'seasonal',
          'serviceAreas',
          'gallery',
          'testimonials',
          'estimate',
        ],
      },
    },
    industryConfig: createDefaultLandscapingIndustryConfig({
      serviceAreas: {
        primaryMetroLabel: 'Raleigh-Durham Triangle',
        countyCoverage: ['Wake County', 'Durham County'],
        climateZoneOrHardinessNote: 'USDA Zone 8a — warm-season Bermuda, Zoysia, and fescue blends.',
      },
      trustSignals: {
        licenseLabel: 'NC Licensed Landscape Contractor',
        bonded: true,
        yearsExperienceHighlight: '10+ Years Serving Wake County',
        certifications: ['NALP Member', 'ICPI Certified Hardscape Installer'],
      },
      gallery: {
        projectSpotlights: [
          {
            id: 'spotlight-north-hills',
            title: 'North Hills Drainage & Flagstone Patio',
            locationLabel: 'Raleigh, NC',
            projectType: 'patio-hardscape',
            scopeSummary: '220 linear feet of French drain paired with a 420 sq ft stone patio.',
            completionTimeframe: '2 weeks',
            materialsUsed: ['Pennsylvania Flagstone', 'River Jack Stone'],
          },
        ],
      },
      testimonials: {
        aggregateRating: {
          averageRating: 4.9,
          reviewCount: 142,
          sourceLabel: 'Google Reviews',
        },
      },
      conversion: {
        financingAvailable: true,
      },
    }),
  };
}

describe('@halden-studio/industries — US Landscaping module', () => {
  it('validates a complete US landscaping client configuration extending ClientConfig', () => {
    const input = createSampleLandscapingConfig();
    const result = validateLandscapingClientConfig(input);

    assert.equal(result.success, true);
    assert.equal(result.issues.length, 0);
    if (!result.success) {
      assert.fail('Expected sample US landscaping client config to validate');
    }

    const typedConfig: ClientConfig<LandscapingIndustryConfig> = result.data;
    assert.equal(typedConfig.business.industry, 'us-landscaping');
    assert.equal(typedConfig.seo.schemaOrgType, 'LandscapingBusiness');
    assert.equal(typedConfig.industryConfig?.services.offersDesignBuild, true);
    assert.equal(typedConfig.industryConfig?.trustSignals.bonded, true);
    assert.equal(typedConfig.industryConfig?.testimonials.aggregateRating?.reviewCount, 142);
    assert.equal(typedConfig.industryConfig?.conversion.financingAvailable, true);
  });

  it('applies defaults cleanly for minimal industry config and helpers', () => {
    const minimalIndustry = landscapingIndustryConfigSchema.parse({
      services: {
        serviceCategories: ['lawn-care'],
      },
      serviceAreas: {},
      trustSignals: {},
      gallery: {},
      testimonials: {},
      conversion: {
        estimateFormConfig: {
          projectTypeOptions: ['Weekly Lawn Care'],
          propertySizeOptions: ['Standard Lot'],
        },
      },
    });

    assert.equal(minimalIndustry.services.offersRecurringMaintenance, true);
    assert.deepEqual(minimalIndustry.services.propertyTypes, ['residential']);
    assert.equal(minimalIndustry.trustSignals.licensedAndInsured, true);
    assert.equal(minimalIndustry.gallery.enableBeforeAfterComparison, true);
    assert.equal(minimalIndustry.conversion.estimateCtaLabel, 'Request a Free Estimate');
    assert.equal(minimalIndustry.conversion.estimateFormConfig.requireAddress, true);

    assert.equal(DEFAULT_LANDSCAPING_SEASONAL_HIGHLIGHTS.length, 4);
    assert.equal(DEFAULT_LANDSCAPING_INDUSTRY_CONFIG.services.serviceCategories.length, 6);

    const seo = createLandscapingSeoDefaults({
      businessName: 'Cedar Ridge Lawn',
      city: 'Boise',
      state: 'ID',
      primaryDomain: 'https://cedarridgelawn.example/',
    });
    assert.equal(seo.canonicalBaseUrl, 'https://cedarridgelawn.example');
    assert.equal(resolveLandscapingSeoTitle('Patios', seo), 'Patios | Cedar Ridge Lawn');
    assert.equal(resolveLandscapingSeoTitle(undefined, seo), seo.defaultTitle);
  });

  it('rejects mismatched industry IDs and invalid landscaping configuration values', () => {
    const wrongIndustry = createSampleLandscapingConfig();
    wrongIndustry.business = {
      ...wrongIndustry.business,
      industry: 'plumbing' as unknown as typeof US_LANDSCAPING_INDUSTRY_ID,
    };

    const wrongResult = validateLandscapingClientConfig(wrongIndustry);
    assert.equal(wrongResult.success, false);
    if (!wrongResult.success) {
      assert.ok(wrongResult.issues.some((issue) => issue.path === 'business.industry'));
    }

    const invalidLandscaping = createSampleLandscapingConfig();
    invalidLandscaping.industryConfig = {
      ...DEFAULT_LANDSCAPING_INDUSTRY_CONFIG,
      services: {
        ...DEFAULT_LANDSCAPING_INDUSTRY_CONFIG.services,
        serviceCategories: [],
      },
      serviceAreas: {
        ...DEFAULT_LANDSCAPING_INDUSTRY_CONFIG.serviceAreas,
        coverageRadiusMiles: 0,
      },
      testimonials: {
        ...DEFAULT_LANDSCAPING_INDUSTRY_CONFIG.testimonials,
        aggregateRating: {
          averageRating: 5.5,
          reviewCount: 0,
        },
      },
      conversion: {
        ...DEFAULT_LANDSCAPING_INDUSTRY_CONFIG.conversion,
        estimateFormConfig: {
          ...DEFAULT_LANDSCAPING_INDUSTRY_CONFIG.conversion.estimateFormConfig,
          projectTypeOptions: [],
        },
      },
    };

    const invalidResult = validateLandscapingClientConfig(invalidLandscaping);
    assert.equal(invalidResult.success, false);
    if (!invalidResult.success) {
      const paths = invalidResult.issues.map((issue) => issue.path);
      assert.ok(paths.includes('industryConfig.services.serviceCategories'));
      assert.ok(paths.includes('industryConfig.serviceAreas.coverageRadiusMiles'));
      assert.ok(paths.includes('industryConfig.testimonials.aggregateRating.averageRating'));
      assert.ok(paths.includes('industryConfig.testimonials.aggregateRating.reviewCount'));
      assert.ok(paths.includes('industryConfig.conversion.estimateFormConfig.projectTypeOptions'));
    }

    assert.throws(
      () => parseLandscapingClientConfig(invalidLandscaping),
      /Invalid US Landscaping client configuration/
    );
  });

  it('renders all landscaping section components cleanly inside Core ThemeProvider', () => {
    const parsed = parseLandscapingClientConfig(createSampleLandscapingConfig());
    const industry = parsed.industryConfig;
    const hero = parsed.website.sections.hero!;

    const html = renderToStaticMarkup(
      <ThemeProvider theme={parsed.branding}>
        <LandscapingHeroSection
          business={parsed.business}
          headline={hero.headline}
          subheadline={hero.subheadline}
          primaryCta={hero.primaryCta}
          secondaryCta={hero.secondaryCta}
          trustSignals={industry.trustSignals}
        />
        <LandscapingTrustBarSection
          business={parsed.business}
          trustSignals={industry.trustSignals}
        />
        <LandscapingServicesSection
          services={parsed.services}
          config={industry.services}
        />
        <LandscapingSeasonalSection highlights={industry.services.seasonalHighlights} />
        <LandscapingServiceAreasSection
          serviceAreas={parsed.serviceAreas}
          config={industry.serviceAreas}
        />
        <LandscapingGallerySection
          gallery={parsed.gallery}
          config={industry.gallery}
        />
        <LandscapingTestimonialsSection
          testimonials={parsed.testimonials}
          config={industry.testimonials}
        />
        <LandscapingEstimateSection
          contact={parsed.contact}
          conversion={industry.conversion}
        />
      </ThemeProvider>
    );

    assert.match(html, /Dependable Landscaping &amp; Outdoor Living in Raleigh, NC/);
    assert.match(html, /NC Licensed Landscape Contractor/);
    assert.match(html, /ICPI Certified Hardscape Installer/);
    assert.match(html, /Lawn Care &amp; Mowing/);
    assert.match(html, /Spring Cleanup &amp; Mulch Refresh/);
    assert.match(html, /Raleigh-Durham Triangle/);
    assert.match(html, /Wake County, Durham County/);
    assert.match(html, /Before/);
    assert.match(html, /After/);
    assert.match(html, /4\.9 \/ 5\.0/);
    assert.match(html, /Based on 142 Google Reviews/);
    assert.match(html, /\(919\) 555-0182/);
    assert.match(html, /Request a Free Estimate/);
    assert.doesNotMatch(html, /estimates@oakridgeoutdoor\.example/);
  });

  it('generates valid single-page and multi-page landscaping configs with WhatsApp defaults and zero fake business data', () => {
    const invalid = validateLandscapingOnboardingInput({
      clientId: 'green-valley',
      businessName: 'Green Valley Turf',
      description: 'Lawn care and garden design.',
      primaryDomain: 'greenvalleyturf.example',
      phone: '(512) 555-0100',
      email: 'info@greenvalleyturf.example',
      address: { city: 'Austin', state: 'TX' },
      serviceAreas: [{ id: 'austin', name: 'Austin', isPrimary: true }],
    });
    assert.equal(invalid.success, false);
    if (!invalid.success) {
      assert.ok(
        invalid.issues.some((i) => i.path === 'leadHandling.whatsappNumber')
      );
    }

    const generated = generateLandscapingClientConfig({
      clientId: 'blue-ridge-lawns',
      businessName: 'Blue Ridge Lawns',
      description: 'Residential lawn care, planting, and hardscaping across Asheville.',
      primaryDomain: 'blueridgelawns.example',
      phone: '(828) 555-0190',
      email: 'hello@blueridgelawns.example',
      address: { city: 'Asheville', state: 'NC', postalCode: '28801' },
      leadHandling: {
        mode: 'whatsapp',
        whatsappNumber: '+1 (828) 555-0190',
      },
      serviceAreas: [{ id: 'asheville', name: 'Asheville', stateOrRegion: 'NC', isPrimary: true }],
      about: {
        story: 'Blue Ridge Lawns is an owner-operated landscaping crew serving Western North Carolina homes.',
      },
      structureMode: 'multi-page',
      enabledPages: ['home', 'about', 'services', 'contact', 'estimate'],
      generateServiceDetailPages: true,
    });

    const check = validateLandscapingClientConfig(generated);
    assert.equal(check.success, true);
    assert.equal(generated.contact.leadHandling?.mode, 'whatsapp');
    assert.equal(generated.website.structure?.mode, 'multi-page');
    assert.deepEqual(generated.testimonials, []);
    assert.deepEqual(generated.gallery, []);
    assert.ok(generated.website.navigation.items.some((i) => i.href === '/services'));
    assert.equal(generated.website.navigation.primaryCta?.href, '/estimate');

    const extraHtml = renderToStaticMarkup(
      <ThemeProvider theme={generated.branding}>
        <LandscapingAboutSection
          business={generated.business}
          about={generated.website.sections.about}
          trustSignals={generated.industryConfig.trustSignals}
          ctaHref="/estimate"
        />
        <LandscapingServicesSection
          services={generated.services}
          config={generated.industryConfig.services}
          serviceDetailBasePath="/services"
        />
        <LandscapingServiceDetailSection
          service={generated.services[0]!}
          otherServices={generated.services.slice(1)}
          serviceAreas={generated.serviceAreas}
        />
        <LandscapingContactSection
          business={generated.business}
          contact={generated.contact}
          serviceAreas={generated.serviceAreas}
        />
        <LandscapingEstimateSection
          contact={generated.contact}
          conversion={generated.industryConfig.conversion}
        />
      </ThemeProvider>
    );

    assert.match(extraHtml, /About Blue Ridge Lawns/);
    assert.match(extraHtml, /href="\/services\/lawn-maintenance"/);
    assert.match(extraHtml, /Message on WhatsApp/);
    assert.match(extraHtml, /Email Address <span[^>]*>\(Optional\)<\/span>/);
  });

  it('renders service card images and about team photos cleanly when configured', () => {
    const configWithImages = generateLandscapingClientConfig({
      clientId: 'cedar-creek-outdoor',
      businessName: 'Cedar Creek Outdoor',
      description: 'Lawn care, custom patios, and drainage solutions in Bend, OR.',
      primaryDomain: 'cedarcreekoutdoor.example',
      phone: '(541) 555-0140',
      email: 'hello@cedarcreekoutdoor.example',
      address: { city: 'Bend', state: 'OR', postalCode: '97701' },
      leadHandling: { mode: 'whatsapp', whatsappNumber: '+15415550140' },
      serviceAreas: [{ id: 'bend', name: 'Bend', stateOrRegion: 'OR', isPrimary: true }],
      about: {
        story: 'Cedar Creek Outdoor brings 12 years of residential landscaping craftsmanship to Central Oregon.',
        teamPhotos: [
          {
            src: '/images/cedar-creek-outdoor/team/crew.png',
            alt: 'Cedar Creek field crew',
            caption: 'Our Central Oregon installation crew',
          },
        ],
      },
      services: [
        {
          id: 'paver-patios',
          title: 'Custom Paver Patios',
          shortDescription: 'Interlocking paver patios engineered for freeze-thaw durability.',
          image: {
            src: '/images/cedar-creek-outdoor/service/patio.png',
            alt: 'Freshly laid paver patio',
            width: 1200,
            height: 800,
          },
        },
      ],
    });

    const html = renderToStaticMarkup(
      <ThemeProvider theme={configWithImages.branding}>
        <LandscapingAboutSection
          business={configWithImages.business}
          about={configWithImages.website.sections.about}
          trustSignals={configWithImages.industryConfig.trustSignals}
        />
        <LandscapingServicesSection
          services={configWithImages.services}
          config={configWithImages.industryConfig.services}
        />
      </ThemeProvider>
    );

    assert.match(html, /src="\/images\/cedar-creek-outdoor\/team\/crew\.png"/);
    assert.match(html, /Our Central Oregon installation crew/);
    assert.match(html, /src="\/images\/cedar-creek-outdoor\/service\/patio\.png"/);
    assert.match(html, /alt="Freshly laid paver patio"/);
  });
});
