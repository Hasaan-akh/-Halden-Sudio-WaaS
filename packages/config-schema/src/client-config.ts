import { z } from 'zod';
import type {
  ClientConfig,
  ValidationIssue,
  ValidationResult,
} from '@halden-studio/shared-types';
import {
  applicationSpecConfigSchema,
  brandingThemeSchema,
  businessInfoSchema,
  contactInfoSchema,
  galleryAssetSchema,
  seoConfigSchema,
  serviceAreaSchema,
  serviceItemSchema,
  testimonialItemSchema,
  websiteConfigSchema,
} from './sections.js';

function assertUniqueIds(
  items: ReadonlyArray<{ id: string }>,
  sectionName: string,
  ctx: z.RefinementCtx
): void {
  const seen = new Set<string>();
  items.forEach((item, index) => {
    if (seen.has(item.id)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Duplicate ${sectionName} id "${item.id}"`,
        path: [sectionName, index, 'id'],
      });
    }
    seen.add(item.id);
  });
}

export const commonClientConfigSchema = z
  .object({
    schemaVersion: z.literal('1.0').default('1.0'),
    business: businessInfoSchema,
    branding: brandingThemeSchema,
    contact: contactInfoSchema,
    services: z.array(serviceItemSchema).min(1, 'At least one service or offering is required'),
    serviceAreas: z.array(serviceAreaSchema).default([]),
    testimonials: z.array(testimonialItemSchema).default([]),
    gallery: z.array(galleryAssetSchema).default([]),
    seo: seoConfigSchema,
    website: websiteConfigSchema,
    industryConfig: z.record(z.unknown()).optional(),
    applicationSpec: applicationSpecConfigSchema.optional(),
  })
  .superRefine((config, ctx) => {
    assertUniqueIds(config.services, 'services', ctx);
    assertUniqueIds(config.serviceAreas, 'serviceAreas', ctx);
    assertUniqueIds(config.testimonials, 'testimonials', ctx);
    assertUniqueIds(config.gallery, 'gallery', ctx);
  });

export type CommonClientConfigInput = z.input<typeof commonClientConfigSchema>;
export type CommonClientConfig = z.output<typeof commonClientConfigSchema>;

// Compile-time guarantee that inferred Zod output satisfies @halden-studio/shared-types
type AssertAssignable<T, _U extends T> = true;
type _VerifyClientConfigAlignment = AssertAssignable<ClientConfig, CommonClientConfig>;

export function formatZodIssues(error: z.ZodError): ValidationIssue[] {
  return error.issues.map((issue) => ({
    path: issue.path.length > 0 ? issue.path.join('.') : '(root)',
    message: issue.message,
    code: issue.code,
  }));
}

export function validateClientConfig(
  input: unknown
): ValidationResult<CommonClientConfig> {
  const result = commonClientConfigSchema.safeParse(input);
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

export function parseClientConfig(input: unknown): CommonClientConfig {
  const result = validateClientConfig(input);
  if (!result.success) {
    const details = result.issues
      .map((issue) => `- ${issue.path}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid Halden Studio client configuration:\n${details}`);
  }
  return result.data;
}

export interface IndustryClientConfigInput<
  TIndustry extends string,
  TIndustryInput extends Record<string, unknown>,
> extends Omit<CommonClientConfigInput, 'business' | 'industryConfig'> {
  business: Omit<CommonClientConfigInput['business'], 'industry'> & {
    industry: TIndustry;
  };
  industryConfig: TIndustryInput;
}

export interface IndustryClientConfig<
  TIndustry extends string,
  TIndustryOutput extends Record<string, unknown>,
> extends Omit<CommonClientConfig, 'business' | 'industryConfig'> {
  business: Omit<CommonClientConfig['business'], 'industry'> & {
    industry: TIndustry;
  };
  industryConfig: TIndustryOutput;
}

/**
 * Composes a typed industry-specific client configuration schema on top of
 * the common client schema while enforcing matching `business.industry`.
 */
export function createIndustryClientConfigSchema<
  TIndustry extends string,
  TIndustrySchema extends z.ZodType<Record<string, unknown>, z.ZodTypeDef, Record<string, unknown>>,
>(
  industryId: TIndustry,
  industryConfigSchema: TIndustrySchema
): z.ZodType<
  IndustryClientConfig<TIndustry, z.output<TIndustrySchema>>,
  z.ZodTypeDef,
  IndustryClientConfigInput<TIndustry, z.input<TIndustrySchema>>
> {
  return commonClientConfigSchema
    .innerType()
    .extend({
      business: businessInfoSchema.extend({
        industry: z.literal(industryId),
      }),
      industryConfig: industryConfigSchema,
    })
    .superRefine((config, ctx) => {
      assertUniqueIds(config.services, 'services', ctx);
      assertUniqueIds(config.serviceAreas, 'serviceAreas', ctx);
      assertUniqueIds(config.testimonials, 'testimonials', ctx);
      assertUniqueIds(config.gallery, 'gallery', ctx);
    }) as unknown as z.ZodType<
    IndustryClientConfig<TIndustry, z.output<TIndustrySchema>>,
    z.ZodTypeDef,
    IndustryClientConfigInput<TIndustry, z.input<TIndustrySchema>>
  >;
}
