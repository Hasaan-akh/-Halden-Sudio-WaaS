import { z } from 'zod';
import {
  createIndustryClientConfigSchema,
  formatZodIssues,
  type CommonClientConfig,
  type CommonClientConfigInput,
} from '@halden-studio/config-schema';
import type {
  ClientConfig,
  ValidationResult,
} from '@halden-studio/shared-types';

export const US_LANDSCAPING_INDUSTRY_ID = 'us-landscaping' as const;

export const landscapingServiceCategorySchema = z.enum([
  'lawn-care',
  'landscape-design',
  'hardscaping',
  'irrigation',
  'tree-and-shrub',
  'outdoor-lighting',
  'drainage-and-grading',
  'seasonal-cleanup',
  'commercial-maintenance',
]);

export const landscapingPropertyTypeSchema = z.enum([
  'residential',
  'commercial',
  'hoa',
]);

export const landscapingSeasonSchema = z.enum([
  'spring',
  'summer',
  'fall',
  'winter',
]);

export const landscapingProjectTypeSchema = z.enum([
  'patio-hardscape',
  'lawn-renovation',
  'outdoor-living',
  'drainage-solution',
  'planting-beds',
  'irrigation-system',
]);

export const landscapingSeasonalHighlightSchema = z.object({
  season: landscapingSeasonSchema,
  title: z.string().trim().min(2).max(100),
  summary: z.string().trim().min(10).max(320),
  recommendedServices: z.array(z.string().trim().min(2).max(80)).min(1),
});

export const landscapingServicesConfigSchema = z.object({
  sectionTitle: z.string().trim().min(2).max(120).default('Landscaping Services'),
  sectionSubtitle: z
    .string()
    .trim()
    .max(320)
    .default('Complete lawn maintenance, landscape design, and hardscaping tailored to local properties.'),
  serviceCategories: z
    .array(landscapingServiceCategorySchema)
    .min(1, 'At least one landscaping service category is required'),
  propertyTypes: z
    .array(landscapingPropertyTypeSchema)
    .min(1)
    .default(['residential']),
  offersRecurringMaintenance: z.boolean().default(true),
  offersDesignBuild: z.boolean().default(true),
  seasonalHighlights: z.array(landscapingSeasonalHighlightSchema).default([]),
});

export const landscapingServiceAreasConfigSchema = z.object({
  sectionTitle: z.string().trim().min(2).max(120).default('Areas We Serve'),
  sectionSubtitle: z
    .string()
    .trim()
    .max(320)
    .default('Dependable crews serving local neighborhoods and surrounding communities.'),
  primaryMetroLabel: z.string().trim().min(2).max(120).optional(),
  coverageRadiusMiles: z.number().int().min(1).max(250).optional(),
  countyCoverage: z.array(z.string().trim().min(2).max(80)).default([]),
  climateZoneOrHardinessNote: z.string().trim().max(240).optional(),
  travelFeePolicy: z.string().trim().max(200).optional(),
});

export const landscapingTrustBadgeSchema = z.object({
  id: z.string().trim().min(2).max(60),
  label: z.string().trim().min(2).max(80),
  detail: z.string().trim().max(160).optional(),
});

export const landscapingTrustSignalsSchema = z.object({
  sectionTitle: z.string().trim().min(2).max(120).default('Why Homeowners Trust Us'),
  licensedAndInsured: z.boolean().default(true),
  licenseLabel: z.string().trim().max(100).optional(),
  bonded: z.boolean().default(false),
  workersCompCovered: z.boolean().default(true),
  yearsExperienceHighlight: z.string().trim().max(80).optional(),
  certifications: z.array(z.string().trim().min(2).max(100)).default([]),
  guarantees: z.array(z.string().trim().min(2).max(140)).default([]),
  badges: z.array(landscapingTrustBadgeSchema).default([]),
});

export const landscapingProjectSpotlightSchema = z.object({
  id: z.string().trim().min(2).max(64),
  title: z.string().trim().min(2).max(120),
  locationLabel: z.string().trim().min(2).max(100),
  projectType: landscapingProjectTypeSchema,
  scopeSummary: z.string().trim().min(10).max(320),
  completionTimeframe: z.string().trim().max(80).optional(),
  materialsUsed: z.array(z.string().trim().min(2).max(80)).default([]),
});

export const landscapingGalleryConfigSchema = z.object({
  sectionTitle: z.string().trim().min(2).max(120).default('Recent Landscaping Projects'),
  sectionSubtitle: z
    .string()
    .trim()
    .max(320)
    .default('Explore turf transformations, custom patios, and outdoor living installations.'),
  enableBeforeAfterComparison: z.boolean().default(true),
  featuredProjectTypes: z.array(landscapingProjectTypeSchema).default(['patio-hardscape', 'lawn-renovation']),
  projectSpotlights: z.array(landscapingProjectSpotlightSchema).default([]),
});

export const landscapingAggregateRatingSchema = z.object({
  averageRating: z.number().min(1).max(5),
  reviewCount: z.number().int().min(1),
  sourceLabel: z.string().trim().min(2).max(60).default('Verified Local Reviews'),
});

export const landscapingTestimonialsConfigSchema = z.object({
  sectionTitle: z.string().trim().min(2).max(120).default('What Local Clients Say'),
  sectionSubtitle: z
    .string()
    .trim()
    .max(320)
    .default('Feedback from homeowners and property managers across our service area.'),
  aggregateRating: landscapingAggregateRatingSchema.optional(),
  highlightedReviewSource: z.string().trim().max(60).optional(),
});

export const landscapingPreferredContactMethodSchema = z.enum([
  'phone',
  'email',
  'text',
]);

export const landscapingEstimateFormConfigSchema = z.object({
  projectTypeOptions: z
    .array(z.string().trim().min(2).max(80))
    .min(1, 'At least one estimate project type option is required'),
  propertySizeOptions: z
    .array(z.string().trim().min(2).max(80))
    .min(1, 'At least one property size option is required'),
  timelineOptions: z.array(z.string().trim().min(2).max(80)).default([]),
  budgetRangeOptions: z.array(z.string().trim().min(2).max(80)).default([]),
  requireAddress: z.boolean().default(true),
  showPreferredContactMethod: z.boolean().default(true),
});

export const landscapingConversionConfigSchema = z.object({
  estimateCtaLabel: z.string().trim().min(2).max(60).default('Request a Free Estimate'),
  estimateSectionHeading: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .default('Request Your Landscaping Estimate'),
  estimateSectionSubheading: z
    .string()
    .trim()
    .max(320)
    .default('Tell us about your property and goals to schedule an on-site walkthrough.'),
  responseTimePromise: z
    .string()
    .trim()
    .max(120)
    .default('Responses within one business day'),
  freeEstimateNote: z
    .string()
    .trim()
    .max(160)
    .default('No-obligation on-site assessment and written estimate'),
  financingAvailable: z.boolean().default(false),
  preferredContactMethods: z
    .array(landscapingPreferredContactMethodSchema)
    .min(1)
    .default(['phone', 'email']),
  estimateFormConfig: landscapingEstimateFormConfigSchema,
});

export const landscapingIndustryConfigSchema = z.object({
  services: landscapingServicesConfigSchema,
  serviceAreas: landscapingServiceAreasConfigSchema,
  trustSignals: landscapingTrustSignalsSchema,
  gallery: landscapingGalleryConfigSchema,
  testimonials: landscapingTestimonialsConfigSchema,
  conversion: landscapingConversionConfigSchema,
});

export type LandscapingServiceCategory = z.infer<typeof landscapingServiceCategorySchema>;
export type LandscapingPropertyType = z.infer<typeof landscapingPropertyTypeSchema>;
export type LandscapingSeason = z.infer<typeof landscapingSeasonSchema>;
export type LandscapingProjectType = z.infer<typeof landscapingProjectTypeSchema>;
export type LandscapingSeasonalHighlight = z.infer<typeof landscapingSeasonalHighlightSchema>;
export type LandscapingServicesConfig = z.infer<typeof landscapingServicesConfigSchema>;
export type LandscapingServiceAreasConfig = z.infer<typeof landscapingServiceAreasConfigSchema>;
export type LandscapingTrustBadge = z.infer<typeof landscapingTrustBadgeSchema>;
export type LandscapingTrustSignals = z.infer<typeof landscapingTrustSignalsSchema>;
export type LandscapingProjectSpotlight = z.infer<typeof landscapingProjectSpotlightSchema>;
export type LandscapingGalleryConfig = z.infer<typeof landscapingGalleryConfigSchema>;
export type LandscapingAggregateRating = z.infer<typeof landscapingAggregateRatingSchema>;
export type LandscapingTestimonialsConfig = z.infer<typeof landscapingTestimonialsConfigSchema>;
export type LandscapingPreferredContactMethod = z.infer<
  typeof landscapingPreferredContactMethodSchema
>;
export type LandscapingEstimateFormConfig = z.infer<typeof landscapingEstimateFormConfigSchema>;
export type LandscapingConversionConfig = z.infer<typeof landscapingConversionConfigSchema>;

export type LandscapingIndustryConfigInput = z.input<typeof landscapingIndustryConfigSchema>;
export type LandscapingIndustryConfig = z.output<typeof landscapingIndustryConfigSchema>;

export interface LandscapingClientConfigInput
  extends Omit<CommonClientConfigInput, 'business' | 'industryConfig'> {
  business: Omit<CommonClientConfigInput['business'], 'industry'> & {
    industry: typeof US_LANDSCAPING_INDUSTRY_ID;
  };
  industryConfig: LandscapingIndustryConfigInput;
}

export interface LandscapingClientConfig
  extends Omit<CommonClientConfig, 'business' | 'industryConfig'> {
  business: Omit<CommonClientConfig['business'], 'industry'> & {
    industry: typeof US_LANDSCAPING_INDUSTRY_ID;
  };
  industryConfig: LandscapingIndustryConfig;
}

export const landscapingClientConfigSchema: z.ZodType<
  LandscapingClientConfig,
  z.ZodTypeDef,
  LandscapingClientConfigInput
> = createIndustryClientConfigSchema(
  US_LANDSCAPING_INDUSTRY_ID,
  landscapingIndustryConfigSchema
);

type AssertAssignable<T, _U extends T> = true;
type _VerifyLandscapingClientConfigAlignment = AssertAssignable<
  ClientConfig<LandscapingIndustryConfig>,
  LandscapingClientConfig
>;

export function validateLandscapingClientConfig(
  input: unknown
): ValidationResult<LandscapingClientConfig> {
  const result = landscapingClientConfigSchema.safeParse(input);
  if (result.success) {
    return {
      success: true,
      data: result.data,
      issues: [],
    };
  }

  return {
    success: false,
    data: null,
    issues: formatZodIssues(result.error),
  };
}

export function parseLandscapingClientConfig(input: unknown): LandscapingClientConfig {
  const result = validateLandscapingClientConfig(input);
  if (!result.success) {
    const details = result.issues
      .map((issue) => `- ${issue.path}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid US Landscaping client configuration:\n${details}`);
  }
  return result.data;
}
