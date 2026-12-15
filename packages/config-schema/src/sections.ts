import { z } from 'zod';
import {
  actionLinkSchema,
  businessHoursEntrySchema,
  domainSchema,
  emailSchema,
  hexColorSchema,
  httpUrlSchema,
  imageAssetSchema,
  navigationItemSchema,
  phoneSchema,
  slugSchema,
} from './primitives.js';

export const businessInfoSchema = z.object({
  id: slugSchema,
  legalName: z.string().trim().min(2).max(160),
  displayName: z.string().trim().min(2).max(120),
  industry: slugSchema,
  tagline: z.string().trim().max(160).optional(),
  description: z.string().trim().min(10).max(1000),
  establishedYear: z
    .number()
    .int()
    .min(1800)
    .max(new Date().getUTCFullYear() + 1)
    .optional(),
  licenseNumber: z.string().trim().max(80).optional(),
  logo: imageAssetSchema.optional(),
});

export const brandingThemeSchema = z.object({
  colors: z.object({
    primary: hexColorSchema,
    secondary: hexColorSchema,
    accent: hexColorSchema,
    background: hexColorSchema,
    surface: hexColorSchema,
    text: hexColorSchema,
    mutedText: hexColorSchema,
  }),
  typography: z
    .object({
      headingFont: z.string().trim().min(1).max(80).optional(),
      bodyFont: z.string().trim().min(1).max(80).optional(),
      scale: z.enum(['compact', 'standard', 'relaxed']).optional(),
    })
    .optional(),
  borderRadius: z.enum(['none', 'sm', 'md', 'lg', 'full']).optional(),
  colorMode: z.enum(['light', 'dark', 'system']).default('light'),
});

export const addressInfoSchema = z.object({
  street: z.string().trim().max(160).optional(),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(2).max(60),
  postalCode: z.string().trim().max(20).optional(),
  country: z.string().trim().min(2).max(60).default('US'),
});

export const socialLinkSchema = z.object({
  platform: z.string().trim().min(1).max(40),
  url: httpUrlSchema,
  label: z.string().trim().max(60).optional(),
});

export const leadHandlingModeSchema = z.enum([
  'whatsapp',
  'email',
  'both',
  'manual',
]);

export const leadHandlingSchema = z
  .object({
    mode: leadHandlingModeSchema.default('email'),
    whatsappNumber: phoneSchema.optional(),
    whatsappPrefillIntro: z.string().trim().max(240).optional(),
    manualInstructions: z.string().trim().max(320).optional(),
  })
  .superRefine((config, ctx) => {
    if (
      (config.mode === 'whatsapp' || config.mode === 'both') &&
      !config.whatsappNumber
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'WhatsApp number is required when lead handling uses WhatsApp',
        path: ['whatsappNumber'],
      });
    }
  });

export const leadRoutingSchema = z.object({
  recipientEmail: emailSchema,
  ccEmails: z.array(emailSchema).optional(),
  subjectPrefix: z.string().trim().max(80).optional(),
  webhookUrl: httpUrlSchema.optional(),
});

export const contactInfoSchema = z.object({
  phone: phoneSchema,
  email: emailSchema,
  address: addressInfoSchema.optional(),
  hours: z.array(businessHoursEntrySchema).default([]),
  socialLinks: z.array(socialLinkSchema).optional(),
  leadHandling: leadHandlingSchema.optional(),
  leadRouting: leadRoutingSchema,
});

export const serviceItemSchema = z.object({
  id: slugSchema,
  title: z.string().trim().min(2).max(120),
  shortDescription: z.string().trim().min(10).max(320),
  fullDescription: z.string().trim().max(2000).optional(),
  category: z.string().trim().max(80).optional(),
  featured: z.boolean().default(false),
  priceSummary: z.string().trim().max(80).optional(),
  highlights: z.array(z.string().trim().min(1).max(120)).optional(),
  image: imageAssetSchema.optional(),
  cta: actionLinkSchema.optional(),
});

export const serviceAreaSchema = z.object({
  id: slugSchema,
  name: z.string().trim().min(2).max(120),
  stateOrRegion: z.string().trim().max(60).optional(),
  postalCodes: z.array(z.string().trim().min(3).max(16)).optional(),
  isPrimary: z.boolean().default(false),
  description: z.string().trim().max(400).optional(),
});

export const testimonialItemSchema = z.object({
  id: slugSchema,
  authorName: z.string().trim().min(1).max(100),
  authorLocation: z.string().trim().max(100).optional(),
  quote: z.string().trim().min(10).max(1000),
  rating: z.number().int().min(1).max(5).optional(),
  source: z.string().trim().max(60).optional(),
  serviceTitle: z.string().trim().max(120).optional(),
  featured: z.boolean().default(false),
});

export const galleryAssetSchema = z.object({
  id: slugSchema,
  image: imageAssetSchema,
  beforeImage: imageAssetSchema.optional(),
  title: z.string().trim().max(120).optional(),
  description: z.string().trim().max(500).optional(),
  category: z.string().trim().max(80).optional(),
  featured: z.boolean().default(false),
});

export const seoConfigSchema = z.object({
  defaultTitle: z.string().trim().min(3).max(120),
  titleTemplate: z.string().trim().max(120).optional(),
  defaultDescription: z.string().trim().min(10).max(320),
  canonicalBaseUrl: httpUrlSchema,
  keywords: z.array(z.string().trim().min(1).max(60)).optional(),
  openGraphImage: imageAssetSchema.optional(),
  robots: z
    .object({
      index: z.boolean(),
      follow: z.boolean(),
    })
    .default({ index: true, follow: true }),
  schemaOrgType: z.string().trim().min(1).max(80).default('LocalBusiness'),
});

export const websiteStructureModeSchema = z.enum(['single-page', 'multi-page']);

export const websitePageKeySchema = z.enum([
  'home',
  'about',
  'services',
  'projects',
  'reviews',
  'contact',
  'estimate',
]);

export const websitePageConfigSchema = z.object({
  key: websitePageKeySchema,
  path: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .refine(
      (value) => value === '/' || /^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(value),
      'Page path must be "/" or a clean lowercase route like "/about"'
    ),
  navLabel: z.string().trim().min(1).max(40),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(320).optional(),
  enabled: z.boolean().default(true),
});

export const websiteStructureSchema = z
  .object({
    mode: websiteStructureModeSchema.default('single-page'),
    pages: z.array(websitePageConfigSchema).default([]),
    generateServiceDetailPages: z.boolean().default(true),
  })
  .superRefine((structure, ctx) => {
    const seenPaths = new Set<string>();
    structure.pages.forEach((page, index) => {
      if (seenPaths.has(page.path)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate page path "${page.path}"`,
          path: ['pages', index, 'path'],
        });
      }
      seenPaths.add(page.path);
    });
    if (structure.mode === 'multi-page') {
      const enabledCount = structure.pages.filter((page) => page.enabled).length;
      if (enabledCount === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'At least one enabled page is required in multi-page mode',
          path: ['pages'],
        });
      }
    }
  });

export const aboutSectionSchema = z.object({
  heading: z.string().trim().min(3).max(160),
  story: z.string().trim().min(20).max(2500),
  highlights: z.array(z.string().trim().min(2).max(140)).optional(),
  teamPhotos: z.array(imageAssetSchema).optional(),
});

export const websiteConfigSchema = z.object({
  siteId: slugSchema,
  primaryDomain: domainSchema,
  additionalDomains: z.array(domainSchema).optional(),
  locale: z.string().trim().min(2).max(20).default('en-US'),
  structure: websiteStructureSchema.optional(),
  navigation: z.object({
    items: z.array(navigationItemSchema).min(1, 'At least one navigation item is required'),
    primaryCta: actionLinkSchema.optional(),
  }),
  sections: z.object({
    hero: z
      .object({
        headline: z.string().trim().min(3).max(160),
        subheadline: z.string().trim().min(5).max(400),
        primaryCta: actionLinkSchema,
        secondaryCta: actionLinkSchema.optional(),
        backgroundImage: imageAssetSchema.optional(),
      })
      .optional(),
    about: aboutSectionSchema.optional(),
    enabledSections: z.array(z.string().trim().min(1).max(60)).default([]),
  }),
  footer: z
    .object({
      copyrightName: z.string().trim().max(120).optional(),
      legalLinks: z.array(actionLinkSchema).optional(),
      showServiceAreas: z.boolean().default(true),
    })
    .default({ showServiceAreas: true }),
  features: z
    .object({
      enableLeadForm: z.boolean(),
      enableTestimonials: z.boolean(),
      enableGallery: z.boolean(),
    })
    .default({
      enableLeadForm: true,
      enableTestimonials: true,
      enableGallery: true,
    }),
});

export const clientPackageTierSchema = z.enum(['starter', 'growth', 'pro']);

export const clientPaymentStatusSchema = z.enum([
  'pending',
  'paid',
  'overdue',
  'paused',
]);

export const clientDeploymentStatusSchema = z.enum([
  'draft',
  'built',
  'deployed',
  'failed',
]);

export const clientAssetCategorySchema = z.enum([
  'logo',
  'hero',
  'service',
  'gallery',
  'team',
  'og',
  'other',
]);

export const clientAssetRecordSchema = z.object({
  id: z.string().trim().min(1).max(120),
  clientId: slugSchema,
  category: clientAssetCategorySchema,
  filename: z.string().trim().min(1).max(160),
  contentType: z.string().trim().min(3).max(80),
  sizeBytes: z.number().int().positive(),
  storageKey: z.string().trim().min(1).max(260),
  publicUrl: z.string().trim().min(1).max(320),
  uploadedAt: z.string().trim().min(1).max(60),
});

export const clientAdminMetadataSchema = z.object({
  clientId: slugSchema,
  packageTier: clientPackageTierSchema.default('starter'),
  paymentStatus: clientPaymentStatusSchema.default('pending'),
  paymentNotes: z.string().trim().max(500).optional(),
  deploymentStatus: clientDeploymentStatusSchema.default('draft'),
  cloudflareProjectName: slugSchema.optional(),
  lastBuildAt: z.string().trim().max(60).optional(),
  lastBuildOutputDir: z.string().trim().max(260).optional(),
  lastDeployAt: z.string().trim().max(60).optional(),
  lastDeployUrl: z.string().trim().max(260).optional(),
  lastDeployLog: z.string().trim().max(4000).optional(),
  lastError: z.string().trim().max(1000).optional(),
  updatedAt: z.string().trim().min(1).max(60),
  createdAt: z.string().trim().min(1).max(60),
});
