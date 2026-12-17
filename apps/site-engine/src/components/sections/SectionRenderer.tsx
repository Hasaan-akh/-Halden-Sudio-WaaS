import type { ReactNode } from 'react';
import {
  BusinessAboutSection,
  BusinessAppBlueprintSection,
  BusinessAreasSection,
  BusinessContactSection,
  BusinessCustomBlocksSection,
  BusinessFaqSection,
  BusinessGallerySection,
  BusinessHeroSection,
  BusinessOfferingDetailSection,
  BusinessOfferingsSection,
  BusinessPricingSection,
  BusinessStatsSection,
  BusinessTestimonialsSection,
  BusinessTrustBarSection,
  LandscapingAboutSection,
  LandscapingContactSection,
  LandscapingGallerySection,
  LandscapingHeroSection,
  LandscapingSeasonalSection,
  LandscapingServiceAreasSection,
  LandscapingServiceDetailSection,
  LandscapingServicesSection,
  LandscapingTestimonialsSection,
  LandscapingTrustBarSection,
  isLandscapingIndustryConfig,
} from '@halden-studio/industries';
import type { ServiceItem } from '@halden-studio/shared-types';
import type { SupportedClientConfig } from '../../lib/client-config';
import { SectionWrapper } from '../shell/SectionWrapper';
import { LeadEstimateSectionClient } from './LeadEstimateSectionClient';

export const DEFAULT_LANDSCAPING_SECTION_ORDER = [
  'hero',
  'trustSignals',
  'services',
  'seasonal',
  'gallery',
  'serviceAreas',
  'testimonials',
  'estimate',
] as const;

export const SUPPORTED_LANDSCAPING_SECTIONS = [
  ...DEFAULT_LANDSCAPING_SECTION_ORDER,
  'about',
  'contact',
] as const;

export const SUPPORTED_GENERAL_SECTIONS = [
  ...SUPPORTED_LANDSCAPING_SECTIONS,
  'stats',
  'pricing',
  'faq',
  'customBlocks',
  'appBlueprint',
] as const;

export type LandscapingSectionType =
  (typeof SUPPORTED_LANDSCAPING_SECTIONS)[number];

export type SupportedSectionType =
  (typeof SUPPORTED_GENERAL_SECTIONS)[number];

type SectionRenderHandler = (config: SupportedClientConfig) => ReactNode;

function resolveEstimateHref(config: SupportedClientConfig): string {
  if (config.website.structure?.mode === 'multi-page') {
    const estimatePage = config.website.structure.pages.find(
      (page) => page.enabled && page.key === 'estimate'
    );
    if (estimatePage) {
      return estimatePage.path;
    }
    const contactPage = config.website.structure.pages.find(
      (page) => page.enabled && page.key === 'contact'
    );
    if (contactPage) {
      return contactPage.path;
    }
  }
  return '#estimate';
}

function resolveServiceDetailBasePath(config: SupportedClientConfig): string | undefined {
  if (
    config.website.structure?.mode === 'multi-page' &&
    config.website.structure.generateServiceDetailPages !== false
  ) {
    const servicesPage = config.website.structure.pages.find(
      (page) => page.enabled && page.key === 'services'
    );
    return servicesPage?.path ?? '/services';
  }
  return undefined;
}

export const SECTION_REGISTRY: Record<SupportedSectionType, SectionRenderHandler> = {
  hero: (config) => {
    const hero = config.website.sections.hero;
    if (!hero) {
      return null;
    }

    if (isLandscapingIndustryConfig(config)) {
      return (
        <LandscapingHeroSection
          business={config.business}
          headline={hero.headline}
          subheadline={hero.subheadline}
          primaryCta={hero.primaryCta}
          secondaryCta={hero.secondaryCta}
          heroImage={hero.backgroundImage}
          trustSignals={config.industryConfig.trustSignals}
        />
      );
    }

    return (
      <BusinessHeroSection
        business={config.business}
        headline={hero.headline}
        subheadline={hero.subheadline}
        primaryCta={hero.primaryCta}
        secondaryCta={hero.secondaryCta}
        heroImage={hero.backgroundImage}
      />
    );
  },

  trustSignals: (config) => {
    if (isLandscapingIndustryConfig(config)) {
      return (
        <LandscapingTrustBarSection
          business={config.business}
          trustSignals={config.industryConfig.trustSignals}
        />
      );
    }
    return <BusinessTrustBarSection config={config.website.sections.trustBar} />;
  },

  stats: (config) => <BusinessStatsSection config={config.website.sections.stats} />,

  about: (config) => {
    if (isLandscapingIndustryConfig(config)) {
      return (
        <LandscapingAboutSection
          business={config.business}
          about={config.website.sections.about}
          trustSignals={config.industryConfig.trustSignals}
          ctaHref={resolveEstimateHref(config)}
        />
      );
    }

    return (
      <BusinessAboutSection
        about={config.website.sections.about}
        businessName={config.business.displayName}
      />
    );
  },

  services: (config) => {
    if (isLandscapingIndustryConfig(config)) {
      return (
        <LandscapingServicesSection
          services={config.services}
          config={config.industryConfig.services}
          serviceDetailBasePath={resolveServiceDetailBasePath(config)}
        />
      );
    }

    return (
      <BusinessOfferingsSection
        services={config.services}
        config={config.website.sections.offeringsConfig}
        serviceDetailBasePath={resolveServiceDetailBasePath(config)}
      />
    );
  },

  pricing: (config) => <BusinessPricingSection config={config.website.sections.pricing} />,

  seasonal: (config) => {
    if (!isLandscapingIndustryConfig(config)) {
      return null;
    }
    return (
      <LandscapingSeasonalSection
        highlights={config.industryConfig.services.seasonalHighlights}
      />
    );
  },

  serviceAreas: (config) => {
    if (isLandscapingIndustryConfig(config)) {
      return (
        <LandscapingServiceAreasSection
          serviceAreas={config.serviceAreas}
          config={config.industryConfig.serviceAreas}
        />
      );
    }
    return (
      <BusinessAreasSection
        serviceAreas={config.serviceAreas}
        config={config.website.sections.areasConfig}
      />
    );
  },

  gallery: (config) => {
    if (!config.website.features.enableGallery) {
      return null;
    }

    if (isLandscapingIndustryConfig(config)) {
      return (
        <LandscapingGallerySection
          gallery={config.gallery}
          config={config.industryConfig.gallery}
        />
      );
    }

    return (
      <BusinessGallerySection
        items={config.gallery}
        config={config.website.sections.galleryConfig}
      />
    );
  },

  testimonials: (config) => {
    if (!config.website.features.enableTestimonials) {
      return null;
    }

    if (isLandscapingIndustryConfig(config)) {
      return (
        <LandscapingTestimonialsSection
          testimonials={config.testimonials}
          config={config.industryConfig.testimonials}
        />
      );
    }

    return (
      <BusinessTestimonialsSection
        testimonials={config.testimonials}
        config={config.website.sections.testimonialsConfig}
      />
    );
  },

  faq: (config) => <BusinessFaqSection config={config.website.sections.faq} />,

  customBlocks: (config) => (
    <BusinessCustomBlocksSection blocks={config.website.sections.customBlocks} />
  ),

  appBlueprint: (config) => <BusinessAppBlueprintSection spec={config.applicationSpec} />,

  contact: (config) => {
    const { leadRouting: _leadRouting, ...publicContact } = config.contact;

    if (isLandscapingIndustryConfig(config)) {
      return (
        <LandscapingContactSection
          business={config.business}
          contact={publicContact}
          serviceAreas={config.serviceAreas}
          estimateHref={resolveEstimateHref(config)}
        />
      );
    }

    return (
      <BusinessContactSection
        business={config.business}
        contact={publicContact}
        serviceAreas={config.serviceAreas}
        inquiryHref={resolveEstimateHref(config)}
      />
    );
  },

  estimate: (config) => {
    if (!config.website.features.enableLeadForm) {
      return null;
    }

    const { leadRouting: _leadRouting, ...publicContact } = config.contact;

    if (isLandscapingIndustryConfig(config)) {
      return (
        <LeadEstimateSectionClient
          siteId={config.website.siteId}
          businessName={config.business.displayName}
          contact={publicContact}
          conversion={config.industryConfig.conversion}
        />
      );
    }

    return (
      <LeadEstimateSectionClient
        siteId={config.website.siteId}
        businessName={config.business.displayName}
        contact={publicContact}
        services={config.services}
        inquiryConfig={config.website.sections.inquiryConfig}
      />
    );
  },
};

export const LANDSCAPING_SECTION_REGISTRY = SECTION_REGISTRY;

function isSupportedSectionType(
  sectionKey: string
): sectionKey is SupportedSectionType {
  return Object.prototype.hasOwnProperty.call(SECTION_REGISTRY, sectionKey);
}

export function resolveEnabledSections(
  config: SupportedClientConfig
): SupportedSectionType[] {
  const configured = config.website.sections.enabledSections;
  const fallbackOrder = isLandscapingIndustryConfig(config)
    ? [...DEFAULT_LANDSCAPING_SECTION_ORDER]
    : ['hero', 'trustSignals', 'services', 'gallery', 'testimonials', 'contact', 'estimate'];

  const sectionKeys = configured.length > 0 ? configured : fallbackOrder;

  for (const key of sectionKeys) {
    if (!isSupportedSectionType(key)) {
      const supported = SUPPORTED_GENERAL_SECTIONS.join(', ');
      throw new Error(
        `Unsupported section type "${key}" for industry "${config.business.industry}". Supported sections: ${supported}.`
      );
    }
  }

  return sectionKeys as SupportedSectionType[];
}

export interface SectionRendererProps {
  config: SupportedClientConfig;
  sections?: SupportedSectionType[];
}

export function SectionRenderer({ config, sections }: SectionRendererProps) {
  const resolvedSections = sections ?? resolveEnabledSections(config);

  return (
    <>
      {resolvedSections.map((sectionType, index) => {
        const renderSection = SECTION_REGISTRY[sectionType];
        const rendered = renderSection(config);

        return (
          <SectionWrapper
            key={`${sectionType}-${index}`}
            sectionType={sectionType}
          >
            {rendered}
          </SectionWrapper>
        );
      })}
    </>
  );
}

export function ServiceDetailPageRenderer({
  config,
  service,
}: {
  config: SupportedClientConfig;
  service: ServiceItem;
}) {
  const serviceBasePath = resolveServiceDetailBasePath(config) ?? '/services';
  const estimateHref = resolveEstimateHref(config);

  return (
    <>
      <SectionWrapper sectionType="serviceDetail">
        {isLandscapingIndustryConfig(config) ? (
          <LandscapingServiceDetailSection
            service={service}
            otherServices={config.services.filter((item) => item.id !== service.id)}
            serviceAreas={config.serviceAreas}
            servicesIndexHref={serviceBasePath}
            estimateHref={estimateHref}
            serviceBasePath={serviceBasePath}
          />
        ) : (
          <BusinessOfferingDetailSection
            service={service}
            otherServices={config.services.filter((item) => item.id !== service.id)}
            serviceAreas={config.serviceAreas}
            servicesIndexHref={serviceBasePath}
            inquiryHref={estimateHref}
            serviceBasePath={serviceBasePath}
          />
        )}
      </SectionWrapper>
      {config.website.features.enableLeadForm ? (
        <SectionWrapper sectionType="estimate">
          {SECTION_REGISTRY.estimate(config)}
        </SectionWrapper>
      ) : null}
    </>
  );
}
