import { z } from 'zod';
import {
  applicationModuleKindSchema,
  brandingThemeSchema,
  businessHoursEntrySchema,
  customBlockItemSchema,
  domainSchema,
  emailSchema,
  faqItemSchema,
  formatZodIssues,
  galleryAssetSchema,
  hexColorSchema,
  imageAssetSchema,
  inquirySectionConfigSchema,
  leadHandlingSchema,
  phoneSchema,
  pricingTierSchema,
  projectTypeSchema,
  serviceAreaSchema,
  serviceItemSchema,
  slugSchema,
  socialLinkSchema,
  statsSectionSchema,
  testimonialItemSchema,
  websitePageConfigSchema,
  websiteStructureModeSchema,
} from '@halden-studio/config-schema';
import type {
  ApplicationModuleSpec,
  ApplicationSpecConfig,
  NavigationItem,
  PricingTierItem,
  ServiceItem,
  ValidationResult,
  WebsitePageConfig,
} from '@halden-studio/shared-types';
import {
  APP_MODULE_PRESETS,
  getIndustryPreset,
} from './presets.js';
import {
  generalClientConfigSchema,
  type GeneralBusinessClientConfig,
} from './schema.js';

const DEFAULT_FALLBACK_PALETTE = getIndustryPreset('custom').palette;

const generalOnboardingColorsSchema = z
  .object({
    primary: hexColorSchema.default(DEFAULT_FALLBACK_PALETTE.primary),
    secondary: hexColorSchema.default(DEFAULT_FALLBACK_PALETTE.secondary),
    accent: hexColorSchema.default(DEFAULT_FALLBACK_PALETTE.accent),
    background: hexColorSchema.default(DEFAULT_FALLBACK_PALETTE.background),
    surface: hexColorSchema.default(DEFAULT_FALLBACK_PALETTE.surface),
    text: hexColorSchema.default(DEFAULT_FALLBACK_PALETTE.text),
    mutedText: hexColorSchema.default(DEFAULT_FALLBACK_PALETTE.mutedText),
  })
  .default(DEFAULT_FALLBACK_PALETTE);

const generalAppInputSchema = z.object({
  appTitle: z.string().trim().min(2).max(140).optional(),
  appSummary: z.string().trim().max(800).optional(),
  primaryRoles: z.array(z.string().trim().min(1).max(60)).optional(),
  selectedModules: z.array(applicationModuleKindSchema).default(['customer-portal', 'dashboard']),
  customModuleNames: z.array(z.string().trim().min(2).max(120)).default([]),
});

export const generalOnboardingInputSchema = z
  .object({
    clientId: slugSchema,
    projectType: projectTypeSchema.default('website'),
    businessName: z.string().trim().min(2).max(120),
    legalName: z.string().trim().min(2).max(160).optional(),
    industry: slugSchema.default('custom'),
    industryLabel: z.string().trim().max(120).optional(),
    niche: z.string().trim().max(160).optional(),
    businessModel: z.string().trim().max(160).optional(),
    tagline: z.string().trim().max(160).optional(),
    description: z.string().trim().min(10).max(1000),
    establishedYear: z.number().int().min(1800).max(new Date().getUTCFullYear() + 1).optional(),
    licenseNumber: z.string().trim().max(80).optional(),
    logo: imageAssetSchema.optional(),
    primaryDomain: domainSchema,
    locale: z.string().trim().min(2).max(20).default('en-US'),
    phone: phoneSchema,
    email: emailSchema,
    address: z
      .object({
        street: z.string().trim().max(160).optional(),
        city: z.string().trim().min(1).max(100),
        state: z.string().trim().min(2).max(60),
        postalCode: z.string().trim().max(20).optional(),
        country: z.string().trim().min(2).max(60).default('US'),
      })
      .optional(),
    hours: z
      .array(businessHoursEntrySchema)
      .default([
        { day: 'monday', open: '09:00', close: '17:00', closed: false },
        { day: 'tuesday', open: '09:00', close: '17:00', closed: false },
        { day: 'wednesday', open: '09:00', close: '17:00', closed: false },
        { day: 'thursday', open: '09:00', close: '17:00', closed: false },
        { day: 'friday', open: '09:00', close: '17:00', closed: false },
        { day: 'saturday', closed: true },
        { day: 'sunday', closed: true },
      ]),
    socialLinks: z.array(socialLinkSchema).optional(),
    leadHandling: leadHandlingSchema.default({ mode: 'email' }),
    leadRouting: z
      .object({
        recipientEmail: emailSchema.optional(),
        ccEmails: z.array(emailSchema).optional(),
        subjectPrefix: z.string().trim().max(80).optional(),
        webhookUrl: z.string().url().optional(),
      })
      .optional(),
    branding: z
      .object({
        colors: generalOnboardingColorsSchema,
        typography: brandingThemeSchema.shape.typography,
        borderRadius: brandingThemeSchema.shape.borderRadius,
        colorMode: z.enum(['light', 'dark', 'system']).default('light'),
      })
      .default({
        colors: DEFAULT_FALLBACK_PALETTE,
        colorMode: 'light',
      }),
    hero: z
      .object({
        headline: z.string().trim().min(3).max(160).optional(),
        subheadline: z.string().trim().min(5).max(400).optional(),
        backgroundImage: imageAssetSchema.optional(),
        primaryCtaLabel: z.string().trim().max(60).optional(),
        secondaryCtaLabel: z.string().trim().max(60).optional(),
      })
      .optional(),
    about: z
      .object({
        heading: z.string().trim().max(160).optional(),
        story: z.string().trim().min(20).max(2500),
        highlights: z.array(z.string().trim().min(2).max(140)).optional(),
        teamPhotos: z.array(imageAssetSchema).optional(),
      })
      .optional(),
    services: z.array(serviceItemSchema).default([]),
    serviceAreas: z.array(serviceAreaSchema).default([]),
    testimonials: z.array(testimonialItemSchema).default([]),
    gallery: z.array(galleryAssetSchema).default([]),
    pricing: z.array(pricingTierSchema).default([]),
    faq: z.array(faqItemSchema).default([]),
    stats: statsSectionSchema.shape.items.default([]),
    customBlocks: z.array(customBlockItemSchema).default([]),
    inquiryConfig: inquirySectionConfigSchema.optional(),
    seo: z
      .object({
        defaultTitle: z.string().trim().max(120).optional(),
        defaultDescription: z.string().trim().max(320).optional(),
        keywords: z.array(z.string().trim().min(1).max(60)).optional(),
        openGraphImage: imageAssetSchema.optional(),
        schemaOrgType: z.string().trim().max(80).optional(),
      })
      .optional(),
    structureMode: websiteStructureModeSchema.default('single-page'),
    enabledPages: z.array(slugSchema).optional(),
    customPages: z.array(websitePageConfigSchema).optional(),
    generateServiceDetailPages: z.boolean().default(true),
    enabledSections: z.array(z.string().trim().min(1).max(60)).optional(),
    features: z
      .object({
        enableLeadForm: z.boolean().default(true),
        enableTestimonials: z.boolean().default(true),
        enableGallery: z.boolean().default(true),
      })
      .default({
        enableLeadForm: true,
        enableTestimonials: true,
        enableGallery: true,
      }),
    appSpec: generalAppInputSchema.optional(),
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

export type GeneralOnboardingInput = z.input<typeof generalOnboardingInputSchema>;
export type ParsedGeneralOnboardingInput = z.output<typeof generalOnboardingInputSchema>;

function applyTemplate(
  template: string,
  replacements: Record<string, string>
): string {
  return Object.entries(replacements).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, value),
    template
  );
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

export function buildDefaultBusinessPages(params: {
  businessName: string;
  offeringsLabel: string;
  projectType: 'website' | 'web-application';
  enabledPages?: string[];
  includeGallery: boolean;
  includeTestimonials: boolean;
  includePricing: boolean;
  includeFaq: boolean;
  customPages?: WebsitePageConfig[];
}): WebsitePageConfig[] {
  if (params.customPages && params.customPages.length > 0) {
    return params.customPages;
  }

  const enabledSet = params.enabledPages ? new Set(params.enabledPages) : null;
  const isEnabled = (key: string, defaultOn: boolean): boolean =>
    enabledSet ? enabledSet.has(key) : defaultOn;

  const builtIn: WebsitePageConfig[] = [
    {
      key: 'home',
      path: '/',
      navLabel: 'Home',
      title: `${params.businessName} | Overview`,
      description: `Overview of ${params.businessName}.`,
      enabled: isEnabled('home', true),
    },
    {
      key: 'about',
      path: '/about',
      navLabel: 'About',
      title: `About ${params.businessName}`,
      description: `Learn about ${params.businessName}, our approach, and our team.`,
      enabled: isEnabled('about', true),
    },
    {
      key: 'services',
      path: '/services',
      navLabel: params.offeringsLabel,
      title: `${params.offeringsLabel} | ${params.businessName}`,
      description: `Explore offerings from ${params.businessName}.`,
      enabled: isEnabled('services', true),
    },
    {
      key: 'pricing',
      path: '/pricing',
      navLabel: 'Pricing',
      title: `Pricing | ${params.businessName}`,
      description: `Plans and pricing options for ${params.businessName}.`,
      enabled: isEnabled('pricing', params.includePricing),
      sections: ['pricing', 'faq', 'estimate'],
    },
    {
      key: 'projects',
      path: '/projects',
      navLabel: 'Showcase',
      title: `Showcase | ${params.businessName}`,
      description: `Featured work and media from ${params.businessName}.`,
      enabled: isEnabled('projects', params.includeGallery),
    },
    {
      key: 'reviews',
      path: '/reviews',
      navLabel: 'Reviews',
      title: `Client Reviews | ${params.businessName}`,
      description: `Verified reviews for ${params.businessName}.`,
      enabled: isEnabled('reviews', params.includeTestimonials),
    },
    {
      key: 'faq',
      path: '/faq',
      navLabel: 'FAQ',
      title: `Frequently Asked Questions | ${params.businessName}`,
      description: `Common questions about ${params.businessName}.`,
      enabled: isEnabled('faq', params.includeFaq),
      sections: ['faq', 'contact'],
    },
    ...(params.projectType === 'web-application'
      ? [
          {
            key: 'app',
            path: '/app',
            navLabel: 'App Preview',
            title: `Application Workspace Preview | ${params.businessName}`,
            description: `Interactive UI preview and system architecture for ${params.businessName}.`,
            enabled: isEnabled('app', true),
            sections: ['appBlueprint', 'estimate'],
          } satisfies WebsitePageConfig,
        ]
      : []),
    {
      key: 'contact',
      path: '/contact',
      navLabel: 'Contact',
      title: `Contact ${params.businessName}`,
      description: `Get in touch with ${params.businessName}.`,
      enabled: isEnabled('contact', true),
    },
    {
      key: 'estimate',
      path: '/estimate',
      navLabel: 'Inquire',
      title: `Start an Inquiry | ${params.businessName}`,
      description: `Submit an inquiry to ${params.businessName}.`,
      enabled: isEnabled('estimate', true),
    },
  ];

  return builtIn;
}

export function buildBusinessNavigation(options: {
  structureMode: 'single-page' | 'multi-page';
  pages: WebsitePageConfig[];
  enabledSections: string[];
  offeringsLabel: string;
  ctaLabel: string;
}): {
  items: NavigationItem[];
  primaryCta: { label: string; href: string };
} {
  if (options.structureMode === 'multi-page') {
    const enabled = options.pages.filter((page) => page.enabled);
    const ctaPage =
      enabled.find((p) => p.key === 'estimate') ??
      enabled.find((p) => p.key === 'contact') ??
      enabled.find((p) => p.key === 'app');
    const items: NavigationItem[] = enabled
      .filter((page) => !ctaPage || page.key !== ctaPage.key)
      .slice(0, 6)
      .map((page) => ({ label: page.navLabel, href: page.path }));

    if (items.length === 0 && enabled[0]) {
      items.push({ label: enabled[0].navLabel, href: enabled[0].path });
    }

    return {
      items,
      primaryCta: {
        label: options.ctaLabel,
        href: ctaPage ? ctaPage.path : '#estimate',
      },
    };
  }

  const anchorMap: Record<string, { label: string; href: string }> = {
    about: { label: 'About', href: '#about' },
    services: { label: options.offeringsLabel, href: '#services' },
    pricing: { label: 'Pricing', href: '#pricing' },
    appBlueprint: { label: 'App Preview', href: '#app-blueprint' },
    gallery: { label: 'Showcase', href: '#gallery' },
    serviceAreas: { label: 'Locations', href: '#service-areas' },
    testimonials: { label: 'Reviews', href: '#testimonials' },
    faq: { label: 'FAQ', href: '#faq' },
    contact: { label: 'Contact', href: '#contact' },
  };

  const sectionSet = new Set(options.enabledSections);
  const items: NavigationItem[] = [{ label: 'Home', href: '#top' }];
  for (const key of Object.keys(anchorMap)) {
    if (sectionSet.has(key) && items.length < 6) {
      items.push(anchorMap[key]!);
    }
  }

  return {
    items,
    primaryCta: {
      label: options.ctaLabel,
      href: sectionSet.has('estimate') ? '#estimate' : '#contact',
    },
  };
}

function buildApplicationSpec(
  input: ParsedGeneralOnboardingInput,
  industryLabel: string
): ApplicationSpecConfig | undefined {
  if (input.projectType !== 'web-application') {
    return undefined;
  }

  const appInput = input.appSpec;
  const selectedKinds = appInput?.selectedModules ?? ['customer-portal', 'dashboard'];
  const presetModules: ApplicationModuleSpec[] = selectedKinds.map((kind) => {
    const preset = APP_MODULE_PRESETS.find((item) => item.kind === kind) ?? APP_MODULE_PRESETS[0]!;
    return {
      id: kind,
      kind,
      name: preset.name,
      description: preset.description,
      routePath: preset.routePath,
      userRoles:
        appInput?.primaryRoles && appInput.primaryRoles.length > 0
          ? appInput.primaryRoles
          : preset.defaultRoles,
      implementationStatus: 'static-ui-preview',
      requiresBackend: preset.requiresBackend,
      requiresDatabase: preset.requiresDatabase,
      requiresAuth: preset.requiresAuth,
      requiresEmail: preset.requiresEmail,
      previewMetrics: preset.previewMetrics,
      sampleRecords: preset.sampleRecords,
    };
  });

  const customModules: ApplicationModuleSpec[] = (appInput?.customModuleNames ?? []).map(
    (name, idx) => ({
      id: `${toSlug(name)}-${idx + 1}`,
      kind: 'custom',
      name,
      description: `Custom ${industryLabel} workflow module specified for ${input.businessName}.`,
      routePath: `/${toSlug(name)}`,
      userRoles:
        appInput?.primaryRoles && appInput.primaryRoles.length > 0
          ? appInput.primaryRoles
          : ['Operator', 'User'],
      implementationStatus: 'blueprint-only',
      requiresBackend: true,
      requiresDatabase: true,
      requiresAuth: true,
      requiresEmail: false,
    })
  );

  const modules = [...presetModules, ...customModules];
  const allRoles = Array.from(
    new Set(
      (appInput?.primaryRoles && appInput.primaryRoles.length > 0
        ? appInput.primaryRoles
        : modules.flatMap((mod) => mod.userRoles)
      ).filter(Boolean)
    )
  );

  return {
    appTitle: appInput?.appTitle || `${input.businessName} Web Application`,
    appSummary:
      appInput?.appSummary ||
      `Frontend UI prototype and module architecture for ${input.businessName} (${industryLabel}). Interactive preview states are static until backend API, database, and auth providers are connected.`,
    primaryRoles: allRoles.length > 0 ? allRoles : ['Customer', 'Operator', 'Admin'],
    modules,
    integrationRequirements: {
      backend: 'Requires server API routes or Cloudflare Workers for live mutations (not active in static export).',
      database: 'No database is provisioned yet; connect PostgreSQL, D1, or Firestore to persist application records.',
      authentication: 'User login and role-based permissions require connecting an authentication provider.',
      emailDelivery: 'Automated transactional email requires configuring an SMTP/API provider (Resend, Postmark, or SES).',
    },
  };
}

export function validateGeneralOnboardingInput(
  input: unknown
): ValidationResult<ParsedGeneralOnboardingInput> {
  const result = generalOnboardingInputSchema.safeParse(input);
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

export function generateGeneralClientConfig(
  rawInput: GeneralOnboardingInput
): GeneralBusinessClientConfig {
  const input = generalOnboardingInputSchema.parse(rawInput);
  const preset = getIndustryPreset(input.industry);
  const cityLabel = input.address?.city ?? 'Your Market';
  const industryLabel = input.industryLabel?.trim() || preset.label;
  const nicheLabel = input.niche?.trim() || industryLabel;

  const palette = input.branding?.colors ?? preset.palette;

  const services: ServiceItem[] =
    input.services.length > 0
      ? input.services
      : preset.defaultServices.map((item) => ({ ...item }));

  const pricingTiers: PricingTierItem[] =
    input.pricing.length > 0
      ? input.pricing
      : preset.defaultPricing.map((item) => ({ ...item }));

  const faqItems =
    input.faq.length > 0 ? input.faq : preset.defaultFaqs.map((item) => ({ ...item }));

  const applicationSpec = buildApplicationSpec(input, industryLabel);

  const hasGallery = input.features.enableGallery && input.gallery.length > 0;
  const hasTestimonials =
    input.features.enableTestimonials && input.testimonials.length > 0;
  const hasLeadForm = input.features.enableLeadForm;
  const hasPricing = pricingTiers.length > 0;
  const hasFaq = faqItems.length > 0;

  const defaultSections = [
    'hero',
    'trustSignals',
    ...(input.stats.length > 0 ? ['stats'] : []),
    ...(input.about ? ['about'] : []),
    'services',
    ...(input.projectType === 'web-application' ? ['appBlueprint'] : []),
    ...(hasPricing ? ['pricing'] : []),
    ...(hasGallery ? ['gallery'] : []),
    ...(input.serviceAreas.length > 0 ? ['serviceAreas'] : []),
    ...(hasTestimonials ? ['testimonials'] : []),
    ...(hasFaq ? ['faq'] : []),
    ...(input.customBlocks.length > 0 ? ['customBlocks'] : []),
    'contact',
    ...(hasLeadForm ? ['estimate'] : []),
  ];

  const enabledSections =
    input.enabledSections && input.enabledSections.length > 0
      ? input.enabledSections
      : defaultSections;

  const offeringsLabel =
    preset.offeringItemLabel === 'Menu & Dining'
      ? 'Menu'
      : preset.offeringItemLabel === 'Collection'
        ? 'Products'
        : preset.offeringItemLabel === 'Program'
          ? 'Programs'
          : 'Services';

  const structurePages = buildDefaultBusinessPages({
    businessName: input.businessName,
    offeringsLabel,
    projectType: input.projectType,
    enabledPages: input.enabledPages,
    includeGallery: hasGallery,
    includeTestimonials: hasTestimonials,
    includePricing: hasPricing,
    includeFaq: hasFaq,
    customPages: input.customPages,
  });

  const structure = {
    mode: input.structureMode,
    pages: structurePages,
    generateServiceDetailPages: input.generateServiceDetailPages,
  };

  const inquiryCtaLabel =
    input.inquiryConfig?.submitLabel || preset.inquiryCtaLabel;

  const navigation = buildBusinessNavigation({
    structureMode: structure.mode,
    pages: structure.pages,
    enabledSections,
    offeringsLabel,
    ctaLabel: inquiryCtaLabel,
  });

  const servicesHref =
    structure.mode === 'multi-page'
      ? (structure.pages.find((p) => p.key === 'services' && p.enabled)?.path ?? '#services')
      : '#services';

  const replacements = {
    businessName: input.businessName,
    city: cityLabel,
    niche: nicheLabel,
  };

  const hero = {
    headline:
      input.hero?.headline ??
      applyTemplate(preset.heroHeadlineTemplate, replacements),
    subheadline:
      input.hero?.subheadline ??
      applyTemplate(preset.heroSubheadlineTemplate, replacements),
    primaryCta: {
      label: input.hero?.primaryCtaLabel || navigation.primaryCta.label,
      href: navigation.primaryCta.href,
    },
    secondaryCta: {
      label: input.hero?.secondaryCtaLabel || `Explore ${offeringsLabel}`,
      href: servicesHref,
    },
    backgroundImage: input.hero?.backgroundImage,
  };

  const trustItems = [
    ...(input.businessModel
      ? [{ id: 'model', label: 'Model', value: input.businessModel }]
      : []),
    ...(input.establishedYear
      ? [{ id: 'est', label: 'Established', value: String(input.establishedYear) }]
      : []),
    ...(input.licenseNumber
      ? [{ id: 'cred', label: 'Registration / ID', value: input.licenseNumber }]
      : []),
    {
      id: 'industry',
      label: input.projectType === 'web-application' ? 'Product Type' : 'Specialty',
      value: industryLabel,
    },
  ];

  return generalClientConfigSchema.parse({
    schemaVersion: '1.0',
    business: {
      id: input.clientId,
      legalName: input.legalName ?? input.businessName,
      displayName: input.businessName,
      industry: input.industry,
      projectType: input.projectType,
      industryLabel,
      niche: input.niche,
      businessModel: input.businessModel,
      tagline: input.tagline || preset.taglineTemplate,
      description: input.description,
      establishedYear: input.establishedYear,
      licenseNumber: input.licenseNumber,
      logo: input.logo,
    },
    branding: {
      colors: palette,
      typography: input.branding?.typography,
      borderRadius: input.branding?.borderRadius ?? 'md',
      colorMode: input.branding?.colorMode ?? 'light',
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
          input.leadRouting?.subjectPrefix ?? `[${input.businessName} Inquiry]`,
        webhookUrl: input.leadRouting?.webhookUrl,
      },
    },
    services,
    serviceAreas: input.serviceAreas,
    testimonials: input.testimonials,
    gallery: input.gallery,
    seo: {
      defaultTitle:
        input.seo?.defaultTitle ||
        `${input.businessName} | ${industryLabel}${input.address ? ` in ${input.address.city}` : ''}`,
      titleTemplate: `%s | ${input.businessName}`,
      defaultDescription: input.seo?.defaultDescription || input.description,
      canonicalBaseUrl: `https://${input.primaryDomain}`,
      keywords:
        input.seo?.keywords ?? [input.businessName, industryLabel, ...(input.niche ? [input.niche] : [])],
      openGraphImage: input.seo?.openGraphImage,
      robots: { index: true, follow: true },
      schemaOrgType: input.seo?.schemaOrgType || preset.schemaOrgType,
    },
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
        trustBar: {
          heading: 'Highlights',
          items: trustItems,
        },
        stats:
          input.stats.length > 0
            ? {
                sectionTitle: 'Key Numbers',
                items: input.stats,
              }
            : undefined,
        pricing:
          hasPricing
            ? {
                sectionTitle: 'Packages & Pricing',
                sectionSubtitle: `Transparent options available from ${input.businessName}.`,
                tiers: pricingTiers,
              }
            : undefined,
        faq:
          hasFaq
            ? {
                sectionTitle: 'Frequently Asked Questions',
                items: faqItems,
              }
            : undefined,
        customBlocks: input.customBlocks.length > 0 ? input.customBlocks : undefined,
        offeringsConfig: {
          sectionTitle: preset.offeringsTitle,
          sectionSubtitle: preset.offeringsSubtitle,
          itemLabel: preset.offeringItemLabel,
          showPricing: true,
        },
        areasConfig: {
          sectionTitle: preset.areasTitle,
          sectionSubtitle: applyTemplate(preset.areasSubtitle, replacements),
        },
        galleryConfig: {
          sectionTitle: preset.galleryTitle,
          sectionSubtitle: preset.gallerySubtitle,
        },
        testimonialsConfig: {
          sectionTitle: preset.testimonialsTitle,
          sectionSubtitle: preset.testimonialsSubtitle,
        },
        inquiryConfig: {
          sectionTitle: input.inquiryConfig?.sectionTitle || preset.inquiryHeading,
          sectionSubtitle: input.inquiryConfig?.sectionSubtitle || preset.inquirySubheading,
          scopeFieldLabel: input.inquiryConfig?.scopeFieldLabel || preset.inquiryScopeLabel,
          scopeFieldPlaceholder:
            input.inquiryConfig?.scopeFieldPlaceholder || preset.inquiryScopePlaceholder,
          scopeOptions: input.inquiryConfig?.scopeOptions || preset.inquiryScopeOptions,
          submitLabel: inquiryCtaLabel,
          emailCapabilityNote:
            input.inquiryConfig?.emailCapabilityNote ||
            'Form submissions require an active webhook or email provider to deliver automated inbox notifications.',
        },
        enabledSections,
      },
      footer: {
        copyrightName: input.legalName ?? input.businessName,
        showServiceAreas: input.serviceAreas.length > 0,
      },
      features: input.features,
    },
    industryConfig: {
      presetId: preset.id,
      customIndustryLabel: industryLabel,
      niche: input.niche,
      businessModel: input.businessModel,
      schemaOrgType: input.seo?.schemaOrgType || preset.schemaOrgType,
    },
    applicationSpec,
  });
}
