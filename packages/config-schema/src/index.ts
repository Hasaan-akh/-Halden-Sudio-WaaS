export {
  actionLinkSchema,
  businessHoursEntrySchema,
  dayOfWeekSchema,
  domainSchema,
  emailSchema,
  hexColorSchema,
  httpUrlSchema,
  imageAssetSchema,
  navigationItemSchema,
  phoneSchema,
  relativeOrHttpUrlSchema,
  slugSchema,
} from './primitives.js';

export {
  addressInfoSchema,
  brandingThemeSchema,
  businessInfoSchema,
  contactInfoSchema,
  galleryAssetSchema,
  leadRoutingSchema,
  seoConfigSchema,
  serviceAreaSchema,
  serviceItemSchema,
  socialLinkSchema,
  testimonialItemSchema,
  websiteConfigSchema,
} from './sections.js';

export {
  commonClientConfigSchema,
  createIndustryClientConfigSchema,
  formatZodIssues,
  parseClientConfig,
  validateClientConfig,
} from './client-config.js';

export type {
  CommonClientConfig,
  CommonClientConfigInput,
  IndustryClientConfig,
  IndustryClientConfigInput,
} from './client-config.js';
