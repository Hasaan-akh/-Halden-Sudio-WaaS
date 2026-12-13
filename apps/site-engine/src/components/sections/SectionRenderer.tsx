import type { ReactNode } from 'react';
import {
  LandscapingGallerySection,
  LandscapingHeroSection,
  LandscapingSeasonalSection,
  LandscapingServiceAreasSection,
  LandscapingServicesSection,
  LandscapingTestimonialsSection,
  LandscapingTrustBarSection,
} from '@halden-studio/industries';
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

export type LandscapingSectionType =
  (typeof DEFAULT_LANDSCAPING_SECTION_ORDER)[number];

type SectionRenderHandler = (config: SupportedClientConfig) => ReactNode;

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

  services: (config) => (
    <LandscapingServicesSection
      services={config.services}
      config={config.industryConfig.services}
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

  estimate: (config) => {
    if (!config.website.features.enableLeadForm) {
      return null;
    }

    const { leadRouting: _leadRouting, ...publicContact } = config.contact;

    return (
      <LeadEstimateSectionClient
        siteId={config.website.siteId}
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
      const supported = DEFAULT_LANDSCAPING_SECTION_ORDER.join(', ');
      throw new Error(
        `Unsupported section type "${key}" for industry "${config.business.industry}". Supported sections: ${supported}.`
      );
    }
  }

  return sectionKeys as LandscapingSectionType[];
}

export interface SectionRendererProps {
  config: SupportedClientConfig;
}

export function SectionRenderer({ config }: SectionRendererProps) {
  const sections = resolveEnabledSections(config);

  return (
    <>
      {sections.map((sectionType, index) => {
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
