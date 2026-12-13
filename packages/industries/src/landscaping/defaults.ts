import { seoConfigSchema, serviceItemSchema } from '@halden-studio/config-schema';
import type { ImageAsset, SeoConfig, ServiceItem } from '@halden-studio/shared-types';
import {
  landscapingIndustryConfigSchema,
  type LandscapingIndustryConfig,
  type LandscapingIndustryConfigInput,
  type LandscapingSeasonalHighlight,
} from './schema.js';

export const DEFAULT_LANDSCAPING_SEASONAL_HIGHLIGHTS: LandscapingSeasonalHighlight[] = [
  {
    season: 'spring',
    title: 'Spring Cleanup & Mulch Refresh',
    summary:
      'Bed edging, winter debris removal, pre-emergent weed control, and fresh hardwood mulch installation.',
    recommendedServices: ['Spring Bed Cleanup', 'Mulch Installation', 'Lawn Aeration'],
  },
  {
    season: 'summer',
    title: 'Turf Health & Irrigation Tuning',
    summary:
      'Consistent mowing schedules, smart irrigation checks, and targeted fertilization for peak summer heat.',
    recommendedServices: ['Weekly Lawn Care', 'Irrigation Audits', 'Shrub Trimming'],
  },
  {
    season: 'fall',
    title: 'Fall Overseeding & Leaf Removal',
    summary:
      'Core aeration, cool-season overseeding, perennial cutbacks, and full-property leaf clearing.',
    recommendedServices: ['Core Aeration & Overseeding', 'Leaf Removal', 'Drainage Prep'],
  },
  {
    season: 'winter',
    title: 'Dormant Pruning & Hardscape Planning',
    summary:
      'Structural pruning during dormancy and design consultations for spring patios and retaining walls.',
    recommendedServices: ['Dormant Pruning', 'Hardscape Design', 'Storm Debris Clearing'],
  },
];

export const DEFAULT_LANDSCAPING_INDUSTRY_CONFIG: LandscapingIndustryConfig =
  landscapingIndustryConfigSchema.parse({
    services: {
      sectionTitle: 'Landscaping & Outdoor Living Services',
      sectionSubtitle:
        'Full-service turf care, custom hardscaping, drainage solutions, and seasonal property maintenance.',
      serviceCategories: [
        'lawn-care',
        'landscape-design',
        'hardscaping',
        'irrigation',
        'drainage-and-grading',
        'seasonal-cleanup',
      ],
      propertyTypes: ['residential', 'commercial'],
      offersRecurringMaintenance: true,
      offersDesignBuild: true,
      seasonalHighlights: DEFAULT_LANDSCAPING_SEASONAL_HIGHLIGHTS,
    },
    serviceAreas: {
      sectionTitle: 'Service Areas',
      sectionSubtitle:
        'Dedicated local crews equipped for regional soil, turf, and weather conditions.',
      coverageRadiusMiles: 25,
      countyCoverage: [],
    },
    trustSignals: {
      sectionTitle: 'Licensed, Insured & Built to Last',
      licensedAndInsured: true,
      bonded: false,
      workersCompCovered: true,
      certifications: ['Locally Owned & Operated', 'Insured Residential & Commercial Crews'],
      guarantees: [
        'Clear Written Estimates Before Work Begins',
        'Clean Jobsite & Walkthrough Guarantee',
      ],
      badges: [],
    },
    gallery: {
      sectionTitle: 'Featured Outdoor Transformations',
      sectionSubtitle:
        'See how thoughtful grading, stonework, and plantings elevate curb appeal and backyard usability.',
      enableBeforeAfterComparison: true,
      featuredProjectTypes: ['patio-hardscape', 'lawn-renovation', 'outdoor-living'],
      projectSpotlights: [],
    },
    testimonials: {
      sectionTitle: 'Trusted by Local Homeowners',
      sectionSubtitle:
        'Verified feedback from residential and commercial landscaping clients.',
    },
    conversion: {
      estimateCtaLabel: 'Request a Free Estimate',
      estimateSectionHeading: 'Schedule Your Landscaping Estimate',
      estimateSectionSubheading:
        'Share a few details about your yard or hardscape project and we will follow up to book a walkthrough.',
      responseTimePromise: 'Same- or next-business-day response',
      freeEstimateNote: 'Complimentary on-site measurement and itemized written quote',
      financingAvailable: false,
      preferredContactMethods: ['phone', 'email', 'text'],
      estimateFormConfig: {
        projectTypeOptions: [
          'Recurring Lawn Maintenance',
          'Landscape Design & Planting',
          'Patio, Walkway or Retaining Wall',
          'Drainage & Grading Solution',
          'Irrigation Installation or Repair',
          'Seasonal Cleanup & Mulching',
        ],
        propertySizeOptions: [
          'Standard Lot (Under 1/4 Acre)',
          'Medium Lot (1/4 to 1/2 Acre)',
          'Large Estate (1/2+ Acre)',
          'Commercial / HOA Property',
        ],
        timelineOptions: [
          'As soon as possible',
          'Within 2–4 weeks',
          'Next season / planning ahead',
        ],
        budgetRangeOptions: [
          'Under $1,500',
          '$1,500 – $5,000',
          '$5,000 – $15,000',
          '$15,000+',
        ],
        requireAddress: true,
        showPreferredContactMethod: true,
      },
    },
  });

export interface LandscapingIndustryOverrides {
  services?: Partial<LandscapingIndustryConfigInput['services']>;
  serviceAreas?: Partial<LandscapingIndustryConfigInput['serviceAreas']>;
  trustSignals?: Partial<LandscapingIndustryConfigInput['trustSignals']>;
  gallery?: Partial<LandscapingIndustryConfigInput['gallery']>;
  testimonials?: Partial<LandscapingIndustryConfigInput['testimonials']>;
  conversion?: Omit<Partial<LandscapingIndustryConfigInput['conversion']>, 'estimateFormConfig'> & {
    estimateFormConfig?: Partial<
      NonNullable<LandscapingIndustryConfigInput['conversion']>['estimateFormConfig']
    >;
  };
}

export function createDefaultLandscapingIndustryConfig(
  overrides?: LandscapingIndustryOverrides
): LandscapingIndustryConfig {
  return landscapingIndustryConfigSchema.parse({
    services: {
      ...DEFAULT_LANDSCAPING_INDUSTRY_CONFIG.services,
      ...overrides?.services,
    },
    serviceAreas: {
      ...DEFAULT_LANDSCAPING_INDUSTRY_CONFIG.serviceAreas,
      ...overrides?.serviceAreas,
    },
    trustSignals: {
      ...DEFAULT_LANDSCAPING_INDUSTRY_CONFIG.trustSignals,
      ...overrides?.trustSignals,
    },
    gallery: {
      ...DEFAULT_LANDSCAPING_INDUSTRY_CONFIG.gallery,
      ...overrides?.gallery,
    },
    testimonials: {
      ...DEFAULT_LANDSCAPING_INDUSTRY_CONFIG.testimonials,
      ...overrides?.testimonials,
    },
    conversion: {
      ...DEFAULT_LANDSCAPING_INDUSTRY_CONFIG.conversion,
      ...overrides?.conversion,
      estimateFormConfig: {
        ...DEFAULT_LANDSCAPING_INDUSTRY_CONFIG.conversion.estimateFormConfig,
        ...overrides?.conversion?.estimateFormConfig,
      },
    },
  });
}

export function createDefaultLandscapingServiceCatalog(
  ctaHref = '#estimate'
): ServiceItem[] {
  const catalog: ServiceItem[] = [
    {
      id: 'lawn-maintenance',
      title: 'Lawn Care & Mowing',
      shortDescription:
        'Scheduled mowing, crisp edging, string trimming, and debris blow-off for healthy turf.',
      category: 'Lawn Care',
      featured: true,
      highlights: ['Weekly or bi-weekly plans', 'Commercial-grade striping', 'Gate-check guarantee'],
      cta: { label: 'Get Lawn Quote', href: ctaHref },
    },
    {
      id: 'landscape-design-planting',
      title: 'Landscape Design & Planting',
      shortDescription:
        'Region-adapted trees, shrubs, ornamental beds, and fresh mulch designed for four-season curb appeal.',
      category: 'Landscape Design',
      featured: true,
      highlights: ['Climate-smart plant selection', 'Soil amendment & bed shaping', 'Mulch or river rock'],
      cta: { label: 'Plan Your Yard', href: ctaHref },
    },
    {
      id: 'hardscaping-patios',
      title: 'Hardscaping & Paver Patios',
      shortDescription:
        'Custom stone patios, walkways, seating walls, and fire pit gathering spaces built on compacted bases.',
      category: 'Hardscaping',
      featured: true,
      highlights: ['Interlocking pavers & natural stone', 'Retaining & garden walls', 'Outdoor steps'],
      cta: { label: 'Discuss Hardscaping', href: ctaHref },
    },
    {
      id: 'drainage-and-grading',
      title: 'Yard Drainage & Grading',
      shortDescription:
        'French drains, downspout extensions, and regrading to protect foundations and eliminate standing water.',
      category: 'Drainage & Grading',
      featured: false,
      highlights: ['French drains & catch basins', 'Swale regrading', 'Erosion control'],
      cta: { label: 'Book Drainage Check', href: ctaHref },
    },
    {
      id: 'seasonal-cleanups',
      title: 'Spring & Fall Cleanups',
      shortDescription:
        'Thorough seasonal leaf removal, perennial cutbacks, bed weeding, and fresh mulch top-offs.',
      category: 'Seasonal Cleanup',
      featured: false,
      highlights: ['Full-property leaf clearing', 'Pruning & bed edging', 'Pre-winter prep'],
      cta: { label: 'Schedule Cleanup', href: ctaHref },
    },
  ];

  return catalog.map((item) => serviceItemSchema.parse(item));
}

export interface CreateLandscapingHeroDefaultsInput {
  businessName: string;
  city: string;
  state: string;
  estimateHref?: string;
  servicesHref?: string;
}

export function createDefaultLandscapingHero({
  businessName,
  city,
  state,
  estimateHref = '#estimate',
  servicesHref = '#services',
}: CreateLandscapingHeroDefaultsInput) {
  return {
    headline: `Dependable Landscaping & Outdoor Living in ${city}, ${state}`,
    subheadline: `${businessName} helps homeowners and local properties keep lawns healthy, beds vibrant, and hardscapes built to endure.`,
    primaryCta: {
      label: 'Request a Free Estimate',
      href: estimateHref,
    },
    secondaryCta: {
      label: 'Explore Services',
      href: servicesHref,
    },
  };
}

export interface CreateLandscapingSeoDefaultsInput {
  businessName: string;
  city: string;
  state: string;
  primaryDomain: string;
  serviceFocus?: string;
  keywords?: string[];
  openGraphImage?: ImageAsset;
  robots?: {
    index: boolean;
    follow: boolean;
  };
}

export function createLandscapingSeoDefaults({
  businessName,
  city,
  state,
  primaryDomain,
  serviceFocus = 'Lawn Care, Landscape Design & Hardscaping',
  keywords,
  openGraphImage,
  robots = { index: true, follow: true },
}: CreateLandscapingSeoDefaultsInput): SeoConfig {
  const normalizedDomain = primaryDomain.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const cityLower = city.trim().toLowerCase();
  const stateLower = state.trim().toLowerCase();

  const defaultKeywords = keywords ?? [
    `landscaping ${cityLower} ${stateLower}`,
    `lawn care ${cityLower}`,
    `hardscaping ${cityLower} ${stateLower}`,
    `landscape design ${cityLower}`,
  ];

  return seoConfigSchema.parse({
    defaultTitle: `${businessName} | Landscaping & Lawn Care in ${city}, ${state}`,
    titleTemplate: `%s | ${businessName}`,
    defaultDescription: `${businessName} provides ${serviceFocus.toLowerCase()} across ${city}, ${state} and surrounding communities. Request a free on-site landscaping estimate.`,
    canonicalBaseUrl: `https://${normalizedDomain}`,
    keywords: defaultKeywords,
    openGraphImage,
    robots,
    schemaOrgType: 'LandscapingBusiness',
  });
}

export function resolveLandscapingSeoTitle(
  pageTitle: string | undefined,
  seo: Pick<SeoConfig, 'defaultTitle' | 'titleTemplate'>
): string {
  const trimmed = pageTitle?.trim();
  if (!trimmed) {
    return seo.defaultTitle;
  }
  if (seo.titleTemplate && seo.titleTemplate.includes('%s')) {
    return seo.titleTemplate.replace('%s', trimmed);
  }
  return trimmed;
}
