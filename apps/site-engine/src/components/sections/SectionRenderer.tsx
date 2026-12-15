import type { ReactNode } from 'react';
import {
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

export type LandscapingSectionType =
  (typeof SUPPORTED_LANDSCAPING_SECTIONS)[number];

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

export const LANDSCAPING_SECTION_REGISTRY: Record<
  LandscapingSectionType,
  SectionRenderHandler
> = {
  hero: (config) => {
    const hero = config.website.sections.hero;
    if (!hero) {
      return null;
    }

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
  },

  trustSignals: (config) => (
    <LandscapingTrustBarSection
      business={config.business}
      trustSignals={config.industryConfig.trustSignals}
    />
  ),

  about: (config) => (
    <LandscapingAboutSection
      business={config.business}
      about={config.website.sections.about}
      trustSignals={config.industryConfig.trustSignals}
      ctaHref={resolveEstimateHref(config)}
    />
  ),

  services: (config) => (
    <LandscapingServicesSection
      services={config.services}
      config={config.industryConfig.services}
      serviceDetailBasePath={resolveServiceDetailBasePath(config)}
    />
  ),

  seasonal: (config) => (
    <LandscapingSeasonalSection
      highlights={config.industryConfig.services.seasonalHighlights}
    />
  ),

  serviceAreas: (config) => (
    <LandscapingServiceAreasSection
      serviceAreas={config.serviceAreas}
      config={config.industryConfig.serviceAreas}
    />
  ),

  gallery: (config) => {
    if (!config.website.features.enableGallery) {
      return null;
    }

    return (
      <LandscapingGallerySection
        gallery={config.gallery}
        config={config.industryConfig.gallery}
      />
    );
  },

  testimonials: (config) => {
    if (!config.website.features.enableTestimonials) {
      return null;
    }

    return (
      <LandscapingTestimonialsSection
        testimonials={config.testimonials}
        config={config.industryConfig.testimonials}
      />
    );
  },

  contact: (config) => {
    const { leadRouting: _leadRouting, ...publicContact } = config.contact;

    return (
      <LandscapingContactSection
        business={config.business}
        contact={publicContact}
        serviceAreas={config.serviceAreas}
        estimateHref={resolveEstimateHref(config)}
      />
    );
  },

  estimate: (config) => {
    if (!config.website.features.enableLeadForm) {
      return null;
    }

    const { leadRouting: _leadRouting, ...publicContact } = config.contact;

    return (
      <LeadEstimateSectionClient
        siteId={config.website.siteId}
        businessName={config.business.displayName}
        contact={publicContact}
        conversion={config.industryConfig.conversion}
      />
    );
  },
};

function isSupportedSectionType(
  sectionKey: string
): sectionKey is LandscapingSectionType {
  return Object.prototype.hasOwnProperty.call(
    LANDSCAPING_SECTION_REGISTRY,
    sectionKey
  );
}

export function resolveEnabledSections(
  config: SupportedClientConfig
): LandscapingSectionType[] {
  const configured = config.website.sections.enabledSections;
  const sectionKeys =
    configured.length > 0 ? configured : [...DEFAULT_LANDSCAPING_SECTION_ORDER];

  for (const key of sectionKeys) {
    if (!isSupportedSectionType(key)) {
      const supported = SUPPORTED_LANDSCAPING_SECTIONS.join(', ');
      throw new Error(
        `Unsupported section type "${key}" for industry "${config.business.industry}". Supported sections: ${supported}.`
      );
    }
  }

  return sectionKeys as LandscapingSectionType[];
}

export interface SectionRendererProps {
  config: SupportedClientConfig;
  sections?: LandscapingSectionType[];
}

export function SectionRenderer({ config, sections }: SectionRendererProps) {
  const resolvedSections = sections ?? resolveEnabledSections(config);

  return (
    <>
      {resolvedSections.map((sectionType, index) => {
        const renderSection = LANDSCAPING_SECTION_REGISTRY[sectionType];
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
        <LandscapingServiceDetailSection
          service={service}
          otherServices={config.services.filter((item) => item.id !== service.id)}
          serviceAreas={config.serviceAreas}
          servicesIndexHref={serviceBasePath}
          estimateHref={estimateHref}
          serviceBasePath={serviceBasePath}
        />
      </SectionWrapper>
      {config.website.features.enableLeadForm ? (
        <SectionWrapper sectionType="estimate">
          {LANDSCAPING_SECTION_REGISTRY.estimate(config)}
        </SectionWrapper>
      ) : null}
    </>
  );
}
