export {
  ALL_SECTION_DEFINITIONS,
  APP_MODULE_PRESETS,
  FONT_PAIRING_PRESETS,
  INDUSTRY_PRESETS,
  getIndustryPreset,
  type AppModulePreset,
  type IndustryPresetDefinition,
} from './presets.js';

export {
  generalClientConfigSchema,
  generalIndustryConfigSchema,
  isLandscapingIndustryConfig,
  parseSupportedClientConfig,
  validateGeneralClientConfig,
  validateSupportedClientConfig,
  type AnyClientConfig,
  type AnyClientConfigInput,
  type GeneralBusinessClientConfig,
  type GeneralBusinessClientConfigInput,
  type GeneralIndustryConfig,
} from './schema.js';

export {
  buildBusinessNavigation,
  buildDefaultBusinessPages,
  generateGeneralClientConfig,
  generalOnboardingInputSchema,
  validateGeneralOnboardingInput,
  type GeneralOnboardingInput,
  type ParsedGeneralOnboardingInput,
} from './generator.js';

export * from './components/index.js';
