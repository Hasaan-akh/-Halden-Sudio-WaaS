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
  aboutSectionSchema,
  addressInfoSchema,
  brandingThemeSchema,
  businessInfoSchema,
  clientAdminMetadataSchema,
  clientAssetCategorySchema,
  clientAssetRecordSchema,
  clientDeploymentStatusSchema,
  clientPackageTierSchema,
  clientPaymentStatusSchema,
  contactInfoSchema,
  galleryAssetSchema,
  leadHandlingModeSchema,
  leadHandlingSchema,
  leadRoutingSchema,
  seoConfigSchema,
  serviceAreaSchema,
  serviceItemSchema,
  socialLinkSchema,
  testimonialItemSchema,
  websiteConfigSchema,
  websitePageConfigSchema,
  websitePageKeySchema,
  websiteStructureModeSchema,
  websiteStructureSchema,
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
