import { z } from 'zod';
import {
  commonClientConfigSchema,
  formatZodIssues,
  type CommonClientConfig,
  type CommonClientConfigInput,
} from '@halden-studio/config-schema';
import type { ClientConfig, ValidationResult } from '@halden-studio/shared-types';
import {
  US_LANDSCAPING_INDUSTRY_ID,
  validateLandscapingClientConfig,
  type LandscapingClientConfig,
  type LandscapingClientConfigInput,
} from '../landscaping/schema.js';

export const generalIndustryConfigSchema = z
  .object({
    presetId: z.string().trim().max(80).optional(),
    customIndustryLabel: z.string().trim().max(120).optional(),
    niche: z.string().trim().max(160).optional(),
    businessModel: z.string().trim().max(160).optional(),
    schemaOrgType: z.string().trim().max(80).optional(),
  })
  .passthrough();

export type GeneralIndustryConfig = z.infer<typeof generalIndustryConfigSchema>;

export type GeneralBusinessClientConfigInput = CommonClientConfigInput;
export type GeneralBusinessClientConfig = CommonClientConfig;

export type AnyClientConfig = LandscapingClientConfig | GeneralBusinessClientConfig;
export type AnyClientConfigInput = LandscapingClientConfigInput | GeneralBusinessClientConfigInput;

export const generalClientConfigSchema = commonClientConfigSchema;

type AssertAssignable<T, _U extends T> = true;
type _VerifyGeneralClientConfigAlignment = AssertAssignable<
  ClientConfig,
  GeneralBusinessClientConfig
>;

export function validateGeneralClientConfig(
  input: unknown
): ValidationResult<GeneralBusinessClientConfig> {
  const result = generalClientConfigSchema.safeParse(input);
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

export function isLandscapingIndustryConfig(
  config: Pick<ClientConfig, 'business' | 'industryConfig'>
): config is LandscapingClientConfig {
  return (
    config.business.industry === US_LANDSCAPING_INDUSTRY_ID &&
    Boolean(config.industryConfig) &&
    typeof config.industryConfig === 'object' &&
    'conversion' in config.industryConfig &&
    'services' in config.industryConfig
  );
}

/**
 * Validates any Halden Studio client config.
 * Preserves strict landscaping validation when `business.industry === 'us-landscaping'`
 * unless it is explicitly a web-application config without landscaping conversion payload,
 * and validates all other industries / custom business types with the general schema.
 */
export function validateSupportedClientConfig(
  input: unknown
): ValidationResult<AnyClientConfig> {
  if (
    typeof input === 'object' &&
    input !== null &&
    'business' in input &&
    typeof (input as { business?: unknown }).business === 'object' &&
    (input as { business?: unknown }).business !== null &&
    (input as { business: { industry?: unknown } }).business.industry ===
      US_LANDSCAPING_INDUSTRY_ID &&
    (input as { business: { projectType?: unknown } }).business.projectType !==
      'web-application'
  ) {
    return validateLandscapingClientConfig(input);
  }

  return validateGeneralClientConfig(input);
}

export function parseSupportedClientConfig(input: unknown): AnyClientConfig {
  const result = validateSupportedClientConfig(input);
  if (!result.success) {
    const details = result.issues
      .map((issue) => `- ${issue.path}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid Halden Studio client configuration:\n${details}`);
  }
  return result.data;
}
