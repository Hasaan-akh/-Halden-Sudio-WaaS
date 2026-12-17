import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@halden-studio/core';
import {
  BusinessAboutSection,
  BusinessAppBlueprintSection,
  BusinessAreasSection,
  BusinessContactSection,
  BusinessCustomBlocksSection,
  BusinessFaqSection,
  BusinessHeroSection,
  BusinessInquirySection,
  BusinessOfferingDetailSection,
  BusinessOfferingsSection,
  BusinessPricingSection,
  BusinessStatsSection,
  BusinessTestimonialsSection,
  BusinessTrustBarSection,
  INDUSTRY_PRESETS,
  generateGeneralClientConfig,
  isLandscapingIndustryConfig,
  validateGeneralOnboardingInput,
  validateSupportedClientConfig,
} from '../index.js';

describe('@halden-studio/industries — General Business & Web Application module', () => {
  it('provides diverse industry presets including landscaping, construction, restaurants, retail, healthcare, education, real estate, logistics, professional services, and custom', () => {
    const ids = INDUSTRY_PRESETS.map((preset) => preset.id);
    for (const expected of [
      'us-landscaping',
      'construction',
      'restaurants',
      'retail',
      'healthcare',
      'education',
      'real-estate',
      'logistics',
      'professional-services',
      'custom',
    ]) {
      assert.ok(ids.includes(expected), `Expected preset "${expected}" in INDUSTRY_PRESETS`);
    }
  });

  it('generates valid configs for arbitrary custom industries and online businesses without physical addresses', () => {
    const validation = validateGeneralOnboardingInput({
      clientId: 'atlas-drone-inspection',
      businessName: 'Atlas Drone Inspection',
      industry: 'aerial-robotics',
      industryLabel: 'Drone & Thermal Inspection',
      niche: 'Solar farm & commercial roof thermography',
      businessModel: 'B2B Inspection Retainers',
      description:
        'Automated aerial thermal surveys and engineering deliverables for commercial energy operators.',
      primaryDomain: 'atlasdrone.example',
      phone: '(303) 555-0188',
      email: 'ops@atlasdrone.example',
      structureMode: 'multi-page',
      enabledPages: ['home', 'about', 'services', 'pricing', 'faq', 'contact', 'estimate'],
      stats: [{ id: 'st1', value: '48h', label: 'Turnaround', note: 'Annotated PDF + CAD' }],
      customBlocks: [
        {
          id: 'blk1',
          title: 'Radiometric Thermal Maps',
          subtitle: 'Deliverables',
          body: 'Exported ortho-mosaics ready for asset maintenance planning.',
          layout: 'text',
          bulletPoints: ['IEC 62446-3 aligned anomalies', 'GPS-tagged fault coordinates'],
          cta: { label: 'Book Survey', href: '#estimate' },
        },
      ],
    });
    assert.equal(validation.success, true);

    const config = generateGeneralClientConfig(validation.data!);
    const check = validateSupportedClientConfig(config);
    assert.equal(check.success, true);
    assert.equal(isLandscapingIndustryConfig(config), false);
    assert.equal(config.business.industry, 'aerial-robotics');
    assert.equal(config.business.industryLabel, 'Drone & Thermal Inspection');
    assert.equal(config.business.niche, 'Solar farm & commercial roof thermography');
    assert.equal(config.contact.address, undefined);
    assert.equal(config.serviceAreas.length, 0);
    assert.ok(config.website.structure?.pages.some((p) => p.path === '/pricing' && p.enabled));
    assert.ok(config.website.structure?.pages.some((p) => p.path === '/faq' && p.enabled));
    assert.ok(config.website.sections.enabledSections.includes('stats'));
    assert.ok(config.website.sections.enabledSections.includes('customBlocks'));
  });

  it('generates and renders web-application configs with honest static-prototype disclaimers across all business sections', () => {
    const appConfig = generateGeneralClientConfig({
      clientId: 'harbor-clinic-app',
      projectType: 'web-application',
      businessName: 'Harbor Integrative Clinic',
      industry: 'healthcare',
      niche: 'Outpatient physiotherapy & recovery',
      businessModel: 'Hybrid Clinic + Patient Portal',
      description: 'Patient scheduling, intake workflows, and care plans for modern clinics.',
      primaryDomain: 'harborclinic.example',
      phone: '(206) 555-0174',
      email: 'care@harborclinic.example',
      address: { city: 'Seattle', state: 'WA', postalCode: '98101' },
      structureMode: 'multi-page',
      appSpec: {
        appTitle: 'Harbor Patient & Intake Workspace',
        selectedModules: ['customer-portal', 'booking-system', 'dashboard'],
        customModuleNames: ['Insurance Verification Queue'],
        primaryRoles: ['Patient', 'Care Coordinator', 'Clinician'],
      },
      about: {
        story: 'Harbor Integrative Clinic combines evidence-based physical therapy with streamlined digital intake.',
      },
      stats: [{ id: 's-patients', value: '2,400+', label: 'Patients Guided' }],
      customBlocks: [
        {
          id: 'blk-intake',
          title: 'Digital Pre-Visit Check-In',
          body: 'Collect patient questionnaires ahead of clinic arrival.',
          layout: 'text',
        },
      ],
      testimonials: [
        {
          id: 'rev-1',
          authorName: 'Devon R.',
          authorLocation: 'Seattle, WA',
          quote: 'Booking follow-ups and reviewing home exercises took less than two minutes.',
          rating: 5,
        },
      ],
      serviceAreas: [{ id: 'seattle', name: 'Downtown Seattle', stateOrRegion: 'WA', isPrimary: true }],
    });

    assert.equal(appConfig.business.projectType, 'web-application');
    assert.equal(appConfig.applicationSpec?.modules.length, 4);
    assert.ok(appConfig.website.structure?.pages.some((p) => p.path === '/app' && p.enabled));

    const hero = appConfig.website.sections.hero!;
    const html = renderToStaticMarkup(
      <ThemeProvider theme={appConfig.branding}>
        <BusinessHeroSection
          business={appConfig.business}
          headline={hero.headline}
          subheadline={hero.subheadline}
          primaryCta={hero.primaryCta}
          secondaryCta={hero.secondaryCta}
          heroImage={hero.backgroundImage}
        />
        <BusinessTrustBarSection config={appConfig.website.sections.trustBar} />
        <BusinessStatsSection config={appConfig.website.sections.stats} />
        <BusinessAboutSection
          businessName={appConfig.business.displayName}
          about={appConfig.website.sections.about}
        />
        <BusinessOfferingsSection
          services={appConfig.services}
          config={appConfig.website.sections.offeringsConfig}
          serviceDetailBasePath="/services"
        />
        <BusinessOfferingDetailSection
          service={appConfig.services[0]!}
          otherServices={appConfig.services.slice(1)}
          serviceAreas={appConfig.serviceAreas}
        />
        <BusinessAppBlueprintSection spec={appConfig.applicationSpec} />
        <BusinessPricingSection config={appConfig.website.sections.pricing} />
        <BusinessFaqSection config={appConfig.website.sections.faq} />
        <BusinessCustomBlocksSection blocks={appConfig.website.sections.customBlocks} />
        <BusinessAreasSection
          serviceAreas={appConfig.serviceAreas}
          config={appConfig.website.sections.areasConfig}
        />
        <BusinessTestimonialsSection
          testimonials={appConfig.testimonials}
          config={appConfig.website.sections.testimonialsConfig}
        />
        <BusinessContactSection
          business={appConfig.business}
          contact={appConfig.contact}
          serviceAreas={appConfig.serviceAreas}
        />
        <BusinessInquirySection
          contact={appConfig.contact}
          services={appConfig.services}
          inquiryConfig={appConfig.website.sections.inquiryConfig}
        />
      </ThemeProvider>
    );

    assert.match(html, /Harbor Patient &amp; Intake Workspace/);
    assert.match(html, /Static UI Prototype Boundary/);
    assert.match(html, /No database is provisioned yet/);
    assert.match(html, /Insurance Verification Queue/);
    assert.match(html, /Digital Pre-Visit Check-In/);
    assert.match(html, /2,400\+/);
    assert.match(html, /Packages &amp; Pricing/);
    assert.match(html, /Frequently Asked Questions/);
    assert.match(html, /care@harborclinic\.example/);
  });
});
