import type {
  ActionLink,
  BusinessHoursEntry,
  HexColor,
  ImageAsset,
  NavigationItem,
  Slug,
} from './common.js';

/**
 * Digital product category generated or blueprinted by Halden Studio.
 */
export type ProjectType = 'website' | 'web-application';

/**
 * Core business identity and metadata common to any business or digital product client.
 */
export interface BusinessInfo {
  id: Slug;
  legalName: string;
  displayName: string;
  industry: Slug;
  projectType?: ProjectType;
  industryLabel?: string;
  niche?: string;
  businessModel?: string;
  tagline?: string;
  description: string;
  establishedYear?: number;
  licenseNumber?: string;
  logo?: ImageAsset;
}

/**
 * Brand color palette and visual theme settings.
 */
export interface BrandingThemeConfig {
  colors: {
    primary: HexColor;
    secondary: HexColor;
    accent: HexColor;
    background: HexColor;
    surface: HexColor;
    text: HexColor;
    mutedText: HexColor;
  };
  typography?: {
    headingFont?: string;
    bodyFont?: string;
    scale?: 'compact' | 'standard' | 'relaxed';
  };
  borderRadius?: 'none' | 'sm' | 'md' | 'lg' | 'full';
  colorMode: 'light' | 'dark' | 'system';
}

/**
 * Physical or mailing address information.
 */
export interface AddressInfo {
  street?: string;
  city: string;
  state: string;
  postalCode?: string;
  country: string;
}

/**
 * External social or directory profile link.
 */
export interface SocialLink {
  platform: string;
  url: string;
  label?: string;
}

/**
 * Website structure mode (single-page vs multi-page static export).
 */
export type WebsiteStructureMode = 'single-page' | 'multi-page';

/**
 * Built-in and custom multi-page route keys.
 */
export type WebsitePageKey =
  | 'home'
  | 'about'
  | 'services'
  | 'projects'
  | 'reviews'
  | 'contact'
  | 'estimate'
  | 'pricing'
  | 'faq'
  | 'app'
  | (string & {});

/**
 * Per-page configuration used when website structure is multi-page.
 */
export interface WebsitePageConfig {
  key: WebsitePageKey;
  path: string;
  navLabel: string;
  title: string;
  description?: string;
  enabled: boolean;
  sections?: string[];
}

/**
 * Website structure configuration controlling single-page vs multi-page output.
 */
export interface WebsiteStructureConfig {
  mode: WebsiteStructureMode;
  pages: WebsitePageConfig[];
  generateServiceDetailPages: boolean;
}

/**
 * Lead capture delivery mode configured for a client website.
 */
export type LeadHandlingMode = 'whatsapp' | 'email' | 'both' | 'manual';

/**
 * Client-configured lead handling preferences.
 */
export interface LeadHandlingConfig {
  mode: LeadHandlingMode;
  whatsappNumber?: string;
  whatsappPrefillIntro?: string;
  manualInstructions?: string;
}

/**
 * Optional About / Company Story section & team photography configuration.
 */
export interface AboutSectionConfig {
  heading: string;
  story: string;
  highlights?: string[];
  teamPhotos?: ImageAsset[];
}

/**
 * Generic trust/highlight bar items for any business type.
 */
export interface TrustBarSectionConfig {
  heading?: string;
  items: Array<{
    id: Slug;
    label: string;
    value?: string;
    detail?: string;
  }>;
}

/**
 * Key metrics / performance / proof strip.
 */
export interface StatsSectionConfig {
  sectionTitle?: string;
  sectionSubtitle?: string;
  items: Array<{
    id: Slug;
    label: string;
    value: string;
    note?: string;
  }>;
}

/**
 * Pricing tier / package item.
 */
export interface PricingTierItem {
  id: Slug;
  name: string;
  price: string;
  billingPeriod?: string;
  description?: string;
  features: string[];
  cta?: ActionLink;
  highlighted?: boolean;
}

/**
 * Pricing / plans section configuration.
 */
export interface PricingSectionConfig {
  sectionTitle?: string;
  sectionSubtitle?: string;
  tiers: PricingTierItem[];
}

/**
 * Frequently asked question item.
 */
export interface FaqItem {
  id: Slug;
  question: string;
  answer: string;
}

/**
 * FAQ section configuration.
 */
export interface FaqSectionConfig {
  sectionTitle?: string;
  sectionSubtitle?: string;
  items: FaqItem[];
}

/**
 * Custom content block for flexible business-specific sections.
 */
export interface CustomBlockItem {
  id: Slug;
  title: string;
  subtitle?: string;
  body: string;
  layout?: 'text' | 'split' | 'cards' | 'cta';
  bulletPoints?: string[];
  image?: ImageAsset;
  cta?: ActionLink;
}

export interface OfferingsSectionDisplayConfig {
  sectionTitle?: string;
  sectionSubtitle?: string;
  itemLabel?: string;
  showPricing?: boolean;
}

export interface AreasSectionDisplayConfig {
  sectionTitle?: string;
  sectionSubtitle?: string;
}

export interface GallerySectionDisplayConfig {
  sectionTitle?: string;
  sectionSubtitle?: string;
}

export interface TestimonialsSectionDisplayConfig {
  sectionTitle?: string;
  sectionSubtitle?: string;
}

/**
 * Configurable inquiry / lead form copy for any business domain.
 */
export interface InquirySectionConfig {
  sectionTitle?: string;
  sectionSubtitle?: string;
  scopeFieldLabel?: string;
  scopeFieldPlaceholder?: string;
  scopeOptions?: string[];
  submitLabel?: string;
  emailCapabilityNote?: string;
}

export type ApplicationModuleKind =
  | 'customer-portal'
  | 'booking-system'
  | 'dashboard'
  | 'user-auth'
  | 'data-management'
  | 'workflow'
  | 'custom';

export type ApplicationImplementationStatus = 'static-ui-preview' | 'blueprint-only';

/**
 * Individual web-application module specification with explicit runtime capability flags.
 */
export interface ApplicationModuleSpec {
  id: Slug;
  kind: ApplicationModuleKind;
  name: string;
  description: string;
  routePath?: string;
  userRoles: string[];
  implementationStatus: ApplicationImplementationStatus;
  requiresBackend: boolean;
  requiresDatabase: boolean;
  requiresAuth: boolean;
  requiresEmail?: boolean;
  previewMetrics?: Array<{ label: string; value: string }>;
  sampleRecords?: Array<{ title: string; status: string; detail?: string }>;
}

/**
 * Blueprint & preview metadata for web-application projects.
 */
export interface ApplicationSpecConfig {
  appTitle: string;
  appSummary: string;
  primaryRoles: string[];
  modules: ApplicationModuleSpec[];
  integrationRequirements: {
    backend: string;
    database: string;
    authentication: string;
    emailDelivery: string;
  };
}

/**
 * Generic lead routing configuration for inquiry submissions.
 */
export interface LeadRoutingConfig {
  recipientEmail: string;
  ccEmails?: string[];
  subjectPrefix?: string;
  webhookUrl?: string;
}

/**
 * Business contact channels, hours, lead handling, and lead routing.
 */
export interface ContactInfo {
  phone: string;
  email: string;
  address?: AddressInfo;
  hours: BusinessHoursEntry[];
  socialLinks?: SocialLink[];
  leadHandling?: LeadHandlingConfig;
  leadRouting: LeadRoutingConfig;
}

/**
 * Generic service, product, or offering item independent of any specific industry.
 */
export interface ServiceItem {
  id: Slug;
  title: string;
  shortDescription: string;
  fullDescription?: string;
  category?: string;
  featured: boolean;
  priceSummary?: string;
  highlights?: string[];
  image?: ImageAsset;
  cta?: ActionLink;
}

/**
 * Geographic area or market served by the business.
 */
export interface ServiceArea {
  id: Slug;
  name: string;
  stateOrRegion?: string;
  postalCodes?: string[];
  isPrimary: boolean;
  description?: string;
}

/**
 * Customer review or testimonial entry.
 */
export interface TestimonialItem {
  id: Slug;
  authorName: string;
  authorLocation?: string;
  quote: string;
  rating?: number;
  source?: string;
  serviceTitle?: string;
  featured: boolean;
}

/**
 * Showcase media asset (supports optional before/after comparison).
 */
export interface GalleryAsset {
  id: Slug;
  image: ImageAsset;
  beforeImage?: ImageAsset;
  title?: string;
  description?: string;
  category?: string;
  featured: boolean;
}

/**
 * Search engine and social sharing metadata defaults.
 */
export interface SeoConfig {
  defaultTitle: string;
  titleTemplate?: string;
  defaultDescription: string;
  canonicalBaseUrl: string;
  keywords?: string[];
  openGraphImage?: ImageAsset;
  robots: {
    index: boolean;
    follow: boolean;
  };
  schemaOrgType: string;
}

/**
 * Website-level routing, navigation, structure, section toggles, and feature flags.
 */
export interface WebsiteConfig {
  siteId: Slug;
  primaryDomain: string;
  additionalDomains?: string[];
  locale: string;
  structure?: WebsiteStructureConfig;
  navigation: {
    items: NavigationItem[];
    primaryCta?: ActionLink;
  };
  sections: {
    hero?: {
      headline: string;
      subheadline: string;
      primaryCta: ActionLink;
      secondaryCta?: ActionLink;
      backgroundImage?: ImageAsset;
    };
    about?: AboutSectionConfig;
    trustBar?: TrustBarSectionConfig;
    stats?: StatsSectionConfig;
    pricing?: PricingSectionConfig;
    faq?: FaqSectionConfig;
    customBlocks?: CustomBlockItem[];
    offeringsConfig?: OfferingsSectionDisplayConfig;
    areasConfig?: AreasSectionDisplayConfig;
    galleryConfig?: GallerySectionDisplayConfig;
    testimonialsConfig?: TestimonialsSectionDisplayConfig;
    inquiryConfig?: InquirySectionConfig;
    enabledSections: string[];
  };
  footer: {
    copyrightName?: string;
    legalLinks?: ActionLink[];
    showServiceAreas: boolean;
  };
  features: {
    enableLeadForm: boolean;
    enableTestimonials: boolean;
    enableGallery: boolean;
  };
}

/**
 * Complete common client configuration contract.
 * Industry-specific modules extend this via `industryConfig`.
 */
export interface ClientConfig<
  TIndustryConfig extends Record<string, unknown> = Record<string, unknown>,
> {
  schemaVersion: '1.0';
  business: BusinessInfo;
  branding: BrandingThemeConfig;
  contact: ContactInfo;
  services: ServiceItem[];
  serviceAreas: ServiceArea[];
  testimonials: TestimonialItem[];
  gallery: GalleryAsset[];
  seo: SeoConfig;
  website: WebsiteConfig;
  industryConfig?: TIndustryConfig;
  applicationSpec?: ApplicationSpecConfig;
}

/**
 * Halden Studio internal admin package tier.
 */
export type ClientPackageTier = 'starter' | 'growth' | 'pro';

/**
 * Halden Studio internal admin payment status.
 */
export type ClientPaymentStatus = 'pending' | 'paid' | 'overdue' | 'paused';

/**
 * Deployment status recorded by the admin dashboard.
 */
export type ClientDeploymentStatus = 'draft' | 'built' | 'deployed' | 'failed';

/**
 * Tenant-isolated uploaded asset descriptor stored by the admin portal.
 */
export type ClientAssetCategory =
  | 'logo'
  | 'hero'
  | 'service'
  | 'gallery'
  | 'team'
  | 'og'
  | 'other';

export interface ClientAssetRecord {
  id: string;
  clientId: Slug;
  category: ClientAssetCategory;
  filename: string;
  contentType: string;
  sizeBytes: number;
  storageKey: string;
  publicUrl: string;
  uploadedAt: string;
}

/**
 * Private Halden Studio admin metadata (never serialized into public static site bundles).
 */
export interface ClientAdminMetadata {
  clientId: Slug;
  packageTier: ClientPackageTier;
  paymentStatus: ClientPaymentStatus;
  paymentNotes?: string;
  deploymentStatus: ClientDeploymentStatus;
  cloudflareProjectName?: string;
  lastBuildAt?: string;
  lastBuildOutputDir?: string;
  lastDeployAt?: string;
  lastDeployUrl?: string;
  lastDeployLog?: string;
  lastError?: string;
  updatedAt: string;
  createdAt: string;
}

