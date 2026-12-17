import { z } from 'zod';
import {
  brandingThemeSchema,
  businessHoursEntrySchema,
  domainSchema,
  emailSchema,
  formatZodIssues,
  galleryAssetSchema,
  hexColorSchema,
  imageAssetSchema,
  leadHandlingSchema,
  phoneSchema,
  serviceAreaSchema,
  serviceItemSchema,
  slugSchema,
  socialLinkSchema,
  testimonialItemSchema,
  websitePageKeySchema,
  websiteStructureModeSchema,
} from '@halden-studio/config-schema';
import type {
  NavigationItem,
  ValidationResult,
  WebsitePageConfig,
  WebsitePageKey,
  WebsiteStructureConfig,
  WebsiteStructureMode,
} from '@halden-studio/shared-types';
import {
  createDefaultLandscapingHero,
  createDefaultLandscapingIndustryConfig,
  createDefaultLandscapingServiceCatalog,
  createLandscapingSeoDefaults,
} from './defaults.js';
import {
  US_LANDSCAPING_INDUSTRY_ID,
  landscapingClientConfigSchema,
  type LandscapingClientConfig,
} from './schema.js';

export const DEFAULT_LANDSCAPING_COLOR_PALETTE = {
  primary: '#1B4332',
  secondary: '#2D6A4F',
  accent: '#B45309',
  background: '#FFFFFF',
  surface: '#F6F7F4',
  text: '#111827',
  mutedText: '#4B5563',
} as const;

export const onboardingBrandingColorsSchema = z
  .object({
    primary: hexColorSchema.default(DEFAULT_LANDSCAPING_COLOR_PALETTE.primary),
    secondary: hexColorSchema.default(DEFAULT_LANDSCAPING_COLOR_PALETTE.secondary),
    accent: hexColorSchema.default(DEFAULT_LANDSCAPING_COLOR_PALETTE.accent),
    background: hexColorSchema.default(DEFAULT_LANDSCAPING_COLOR_PALETTE.background),
    surface: hexColorSchema.default(DEFAULT_LANDSCAPING_COLOR_PALETTE.surface),
    text: hexColorSchema.default(DEFAULT_LANDSCAPING_COLOR_PALETTE.text),
    mutedText: hexColorSchema.default(DEFAULT_LANDSCAPING_COLOR_PALETTE.mutedText),
  })
  .default(DEFAULT_LANDSCAPING_COLOR_PALETTE);

export const landscapingOnboardingInputSchema = z
  .object({
    clientId: slugSchema,
    businessName: z.string().trim().min(2, 'Business name is required').max(120),
    legalName: z.string().trim().min(2).max(160).optional(),
    industry: z.literal(US_LANDSCAPING_INDUSTRY_ID).default(US_LANDSCAPING_INDUSTRY_ID),
    tagline: z.string().trim().max(160).optional(),
    description: z
      .string()
      .trim()
      .min(10, 'Business description must be at least 10 characters')
      .max(1000),
    establishedYear: z
      .number()
      .int()
      .min(1800)
      .max(new Date().getUTCFullYear() + 1)
      .optional(),
    licenseNumber: z.string().trim().max(80).optional(),
    logo: imageAssetSchema.optional(),
    primaryDomain: domainSchema,
    locale: z.string().trim().min(2).max(20).default('en-US'),
    phone: phoneSchema,
    email: emailSchema,
    address: z.object({
      street: z.string().trim().max(160).optional(),
      city: z.string().trim().min(1, 'City is required').max(100),
      state: z.string().trim().min(2, 'State is required').max(60),
      postalCode: z.string().trim().max(20).optional(),
      country: z.string().trim().min(2).max(60).default('US'),
    }),
    hours: z.array(businessHoursEntrySchema).default([
      { day: 'monday', open: '08:00', close: '17:00', closed: false },
      { day: 'tuesday', open: '08:00', close: '17:00', closed: false },
      { day: 'wednesday', open: '08:00', close: '17:00', closed: false },
      { day: 'thursday', open: '08:00', close: '17:00', closed: false },
      { day: 'friday', open: '08:00', close: '17:00', closed: false },
      { day: 'saturday', closed: true },
      { day: 'sunday', closed: true },
    ]),
    socialLinks: z.array(socialLinkSchema).optional(),
    leadHandling: leadHandlingSchema.default({ mode: 'whatsapp' }),
    leadRouting: z
      .object({
        recipientEmail: emailSchema.optional(),
        ccEmails: z.array(emailSchema).optional(),
        subjectPrefix: z.string().trim().max(80).optional(),
        webhookUrl: z.string().trim().url().optional(),
      })
      .optional(),
    branding: z
      .object({
        colors: onboardingBrandingColorsSchema,
        typography: brandingThemeSchema.shape.typography.optional(),
        borderRadius: brandingThemeSchema.shape.borderRadius.optional(),
        colorMode: brandingThemeSchema.shape.colorMode.default('light'),
      })
      .default({
        colors: DEFAULT_LANDSCAPING_COLOR_PALETTE,
        colorMode: 'light',
      }),
    hero: z
      .object({
        headline: z.string().trim().min(3).max(160).optional(),
        subheadline: z.string().trim().min(5).max(400).optional(),
        backgroundImage: imageAssetSchema.optional(),
        primaryCtaLabel: z.string().trim().min(2).max(60).optional(),
        secondaryCtaLabel: z.string().trim().min(2).max(60).optional(),
      })
      .optional(),
    about: z
      .object({
        heading: z.string().trim().min(3).max(160).optional(),
        story: z.string().trim().min(20).max(2500),
        highlights: z.array(z.string().trim().min(2).max(140)).optional(),
        teamPhotos: z.array(imageAssetSchema).optional(),
      })
      .optional(),
    services: z.array(serviceItemSchema).optional(),
    serviceAreas: z
      .array(serviceAreaSchema)
      .min(1, 'At least one service area is required'),
    testimonials: z.array(testimonialItemSchema).default([]),
    gallery: z.array(galleryAssetSchema).default([]),
    seo: z
      .object({
        defaultTitle: z.string().trim().min(3).max(120).optional(),
        defaultDescription: z.string().trim().min(10).max(320).optional(),
        keywords: z.array(z.string().trim().min(1).max(60)).optional(),
        openGraphImage: imageAssetSchema.optional(),
      })
      .optional(),
    structureMode: websiteStructureModeSchema.default('single-page'),
    enabledPages: z
      .array(websitePageKeySchema)
      .default(['home', 'about', 'services', 'projects', 'reviews', 'contact', 'estimate']),
    generateServiceDetailPages: z.boolean().default(true),
    enabledSections: z.array(z.string().trim().min(1).max(60)).optional(),
    features: z
      .object({
        enableLeadForm: z.boolean().default(true),
        enableTestimonials: z.boolean().default(true),
        enableGallery: z.boolean().default(true),
      })
      .optional(),
  })
  .superRefine((input, ctx) => {
    if (
      (input.leadHandling.mode === 'whatsapp' || input.leadHandling.mode === 'both') &&
      !input.leadHandling.whatsappNumber
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'WhatsApp number is required when lead handling uses WhatsApp',
        path: ['leadHandling', 'whatsappNumber'],
      });
    }
  });

export type LandscapingOnboardingInput = z.input<typeof landscapingOnboardingInputSchema>;
export type ParsedLandscapingOnboardingInput = z.output<typeof landscapingOnboardingInputSchema>;

export interface BuildLandscapingPagesOptions {
  businessName: string;
  city: string;
  state: string;
  enabledPages?: WebsitePageKey[];
  includeGallery?: boolean;
  includeTestimonials?: boolean;
}

const MULTI_PAGE_ORDER = [
  'home',
  'about',
  'services',
  'projects',
  'reviews',
  'contact',
  'estimate',
] as const satisfies readonly WebsitePageKey[];

type LandscapingPageKey = (typeof MULTI_PAGE_ORDER)[number];

export function buildDefaultLandscapingPages({
  businessName,
  city,
  state,
  enabledPages = [...MULTI_PAGE_ORDER],
  includeGallery = true,
  includeTestimonials = true,
}: BuildLandscapingPagesOptions): WebsitePageConfig[] {
  const enabledSet = new Set<WebsitePageKey>(enabledPages);
  enabledSet.add('home');

  const definitions: Record<LandscapingPageKey, Omit<WebsitePageConfig, 'enabled'>> = {
    home: {
      key: 'home',
      path: '/',
      navLabel: 'Home',
      title: `${businessName} | Landscaping in ${city}, ${state}`,
      description: `${businessName} provides professional lawn care, landscape design, and outdoor living services in ${city}, ${state}.`,
    },
    about: {
      key: 'about',
      path: '/about',
      navLabel: 'About',
      title: `About ${businessName}`,
      description: `Learn about ${businessName}, our local crew standards, and landscaping experience in ${city}, ${state}.`,
    },
    services: {
      key: 'services',
      path: '/services',
      navLabel: 'Services',
      title: `Landscaping Services in ${city}, ${state}`,
      description: `Explore residential and commercial lawn care, landscape design, hardscaping, and seasonal services by ${businessName}.`,
    },
    projects: {
      key: 'projects',
      path: '/projects',
      navLabel: 'Projects',
      title: `Recent Landscaping Projects`,
      description: `Browse completed outdoor living, turf, and hardscaping transformations in ${city}, ${state}.`,
    },
    reviews: {
      key: 'reviews',
      path: '/reviews',
      navLabel: 'Reviews',
      title: `Client Reviews & Testimonials`,
      description: `Read verified homeowner and property manager reviews for ${businessName}.`,
    },
    contact: {
      key: 'contact',
      path: '/contact',
      navLabel: 'Contact',
      title: `Contact ${businessName}`,
      description: `Get in touch with ${businessName} in ${city}, ${state} for local landscaping service inquiries.`,
    },
    estimate: {
      key: 'estimate',
      path: '/estimate',
      navLabel: 'Free Estimate',
      title: `Request a Free Landscaping Estimate`,
      description: `Schedule an on-site landscaping consultation and written estimate with ${businessName}.`,
    },
  };

  return MULTI_PAGE_ORDER.map((key) => {
    let enabled = enabledSet.has(key);
    if (key === 'projects' && !includeGallery) {
      enabled = false;
    }
    if (key === 'reviews' && !includeTestimonials) {
      enabled = false;
    }
    return {
      ...definitions[key],
      enabled,
    };
  });
}

export function buildLandscapingNavigation(options: {
  mode: WebsiteStructureMode;
  pages: WebsitePageConfig[];
  enabledSections: string[];
  enableLeadForm: boolean;
  ctaLabel?: string;
}): { items: NavigationItem[]; primaryCta?: { label: string; href: string } } {
  const { mode, pages, enabledSections, enableLeadForm, ctaLabel = 'Free Estimate' } = options;

  if (mode === 'multi-page') {
    const enabled = pages.filter((page) => page.enabled);
    const items: NavigationItem[] = enabled
      .filter((page) => page.key !== 'home' && page.key !== 'estimate')
      .map((page) => ({
        label: page.navLabel,
        href: page.path,
      }));

    if (items.length === 0) {
      items.push({ label: 'Home', href: '/' });
    }

    const estimatePage = enabled.find((page) => page.key === 'estimate');
    const contactPage = enabled.find((page) => page.key === 'contact');
    const ctaHref = estimatePage?.path ?? contactPage?.path;

    return {
      items,
      primaryCta: ctaHref ? { label: ctaLabel, href: ctaHref } : undefined,
    };
  }

  const sectionAnchors: Array<{ key: string; label: string; href: string }> = [
    { key: 'services', label: 'Services', href: '#services' },
    { key: 'about', label: 'About', href: '#about' },
    { key: 'gallery', label: 'Projects', href: '#gallery' },
    { key: 'serviceAreas', label: 'Service Areas', href: '#service-areas' },
    { key: 'testimonials', label: 'Reviews', href: '#testimonials' },
  ];

  const sectionSet = new Set(enabledSections);
  const items: NavigationItem[] = sectionAnchors
    .filter((item) => sectionSet.has(item.key))
    .map(({ label, href }) => ({ label, href }));

  if (items.length === 0) {
    items.push({ label: 'Home', href: '/' });
  }

  return {
    items,
    primaryCta:
      enableLeadForm && sectionSet.has('estimate')
        ? { label: ctaLabel, href: '#estimate' }
        : undefined,
  };
}

export function validateLandscapingOnboardingInput(
  input: unknown
): ValidationResult<ParsedLandscapingOnboardingInput> {
  const result = landscapingOnboardingInputSchema.safeParse(input);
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

export function generateLandscapingClientConfig(
  rawInput: LandscapingOnboardingInput
): LandscapingClientConfig {
  const input = landscapingOnboardingInputSchema.parse(rawInput);
  const estimateHref = input.structureMode === 'multi-page' ? '/estimate' : '#estimate';
  const servicesHref = input.structureMode === 'multi-page' ? '/services' : '#services';

  const hasGallery = input.gallery.length > 0;
  const hasTestimonials = input.testimonials.length > 0;
  const enableLeadForm = input.features?.enableLeadForm ?? true;
  const enableGallery = input.features?.enableGallery ?? hasGallery;
  const enableTestimonials = input.features?.enableTestimonials ?? hasTestimonials;

  const defaultSections: string[] = ['hero', 'trustSignals'];
  if (input.about) {
    defaultSections.push('about');
  }
  defaultSections.push('services', 'seasonal');
  if (enableGallery) {
    defaultSections.push('gallery');
  }
  defaultSections.push('serviceAreas');
  if (enableTestimonials) {
    defaultSections.push('testimonials');
  }
  if (enableLeadForm) {
    defaultSections.push('estimate');
  }

  const enabledSections =
    input.enabledSections && input.enabledSections.length > 0
      ? input.enabledSections
      : defaultSections;

  const pages = buildDefaultLandscapingPages({
    businessName: input.businessName,
    city: input.address.city,
    state: input.address.state,
    enabledPages: input.enabledPages,
    includeGallery: enableGallery,
    includeTestimonials: enableTestimonials,
  });

  const structure: WebsiteStructureConfig = {
    mode: input.structureMode,
    pages: input.structureMode === 'multi-page' ? pages : [],
    generateServiceDetailPages: input.generateServiceDetailPages,
  };

  const navigation = buildLandscapingNavigation({
    mode: input.structureMode,
    pages,
    enabledSections,
    enableLeadForm,
    ctaLabel: input.hero?.primaryCtaLabel ?? 'Free Estimate',
  });

  const defaultHero = createDefaultLandscapingHero({
    businessName: input.businessName,
    city: input.address.city,
    state: input.address.state,
    estimateHref,
    servicesHref,
  });

  const hero = {
    headline: input.hero?.headline ?? defaultHero.headline,
    subheadline: input.hero?.subheadline ?? defaultHero.subheadline,
    primaryCta: {
      label: input.hero?.primaryCtaLabel ?? defaultHero.primaryCta.label,
      href: estimateHref,
    },
    secondaryCta: {
      label: input.hero?.secondaryCtaLabel ?? defaultHero.secondaryCta.label,
      href: servicesHref,
    },
    backgroundImage: input.hero?.backgroundImage,
  };

  const services =
    input.services && input.services.length > 0
      ? input.services
      : createDefaultLandscapingServiceCatalog(estimateHref);

  const defaultSeo = createLandscapingSeoDefaults({
    businessName: input.businessName,
    city: input.address.city,
    state: input.address.state,
    primaryDomain: input.primaryDomain,
    keywords: input.seo?.keywords,
    openGraphImage: input.seo?.openGraphImage,
  });

  const seo = {
    ...defaultSeo,
    defaultTitle: input.seo?.defaultTitle ?? defaultSeo.defaultTitle,
    defaultDescription: input.seo?.defaultDescription ?? defaultSeo.defaultDescription,
    keywords: input.seo?.keywords ?? defaultSeo.keywords,
    openGraphImage: input.seo?.openGraphImage ?? defaultSeo.openGraphImage,
  };

  const industryConfig = createDefaultLandscapingIndustryConfig({
    serviceAreas: {
      primaryMetroLabel: `${input.address.city}, ${input.address.state} Service Area`,
    },
    conversion: {
      preferredContactMethods:
        input.leadHandling.mode === 'whatsapp'
          ? ['phone', 'text', 'email']
          : ['phone', 'email', 'text'],
      estimateFormConfig: {
        projectTypeOptions: services.map((service) => service.title),
      },
    },
  });

  return landscapingClientConfigSchema.parse({
    schemaVersion: '1.0',
    business: {
      id: input.clientId,
      legalName: input.legalName ?? input.businessName,
      displayName: input.businessName,
      industry: US_LANDSCAPING_INDUSTRY_ID,
      tagline: input.tagline,
      description: input.description,
      establishedYear: input.establishedYear,
      licenseNumber: input.licenseNumber,
      logo: input.logo,
    },
    branding: {
      colors: input.branding.colors,
      typography: input.branding.typography,
      borderRadius: input.branding.borderRadius ?? 'md',
      colorMode: input.branding.colorMode,
    },
    contact: {
      phone: input.phone,
      email: input.email,
      address: input.address,
      hours: input.hours,
      socialLinks: input.socialLinks,
      leadHandling: input.leadHandling,
      leadRouting: {
        recipientEmail: input.leadRouting?.recipientEmail ?? input.email,
        ccEmails: input.leadRouting?.ccEmails,
        subjectPrefix:
          input.leadRouting?.subjectPrefix ?? `[${input.businessName} Estimate]`,
        webhookUrl: input.leadRouting?.webhookUrl,
      },
    },
    services,
    serviceAreas: input.serviceAreas,
    testimonials: input.testimonials,
    gallery: input.gallery,
    seo,
    website: {
      siteId: input.clientId,
      primaryDomain: input.primaryDomain,
      locale: input.locale,
      structure,
      navigation,
      sections: {
        hero,
        about: input.about
          ? {
              heading: input.about.heading ?? `About ${input.businessName}`,
              story: input.about.story,
              highlights: input.about.highlights,
              teamPhotos: input.about.teamPhotos,
            }
          : undefined,
        enabledSections,
      },
      footer: {
        copyrightName: input.legalName ?? input.businessName,
        showServiceAreas: true,
      },
      features: {
        enableLeadForm,
        enableTestimonials,
        enableGallery,
      },
    },
    industryConfig,
  });
}
