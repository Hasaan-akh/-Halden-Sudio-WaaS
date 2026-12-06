import type {
  ActionLink,
  BusinessHoursEntry,
  HexColor,
  ImageAsset,
  NavigationItem,
  Slug,
} from './common.js';

/**
 * Core business identity and metadata common to any local service client.
 */
export interface BusinessInfo {
  id: Slug;
  legalName: string;
  displayName: string;
  industry: Slug;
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
 * Generic lead routing configuration for inquiry submissions.
 */
export interface LeadRoutingConfig {
  recipientEmail: string;
  ccEmails?: string[];
  subjectPrefix?: string;
  webhookUrl?: string;
}

/**
 * Business contact channels, hours, and lead routing.
 */
export interface ContactInfo {
  phone: string;
  email: string;
  address?: AddressInfo;
  hours: BusinessHoursEntry[];
  socialLinks?: SocialLink[];
  leadRouting: LeadRoutingConfig;
}

/**
 * Generic service offering item independent of any specific industry.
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
 * Geographic area served by the business.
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
 * Website-level routing, navigation, section toggles, and feature flags.
 */
export interface WebsiteConfig {
  siteId: Slug;
  primaryDomain: string;
  additionalDomains?: string[];
  locale: string;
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
}
