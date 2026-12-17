import {
  isLandscapingIndustryConfig,
  type AnyClientConfig,
} from '@halden-studio/industries';
import type { NavigationItem, ServiceItem, WebsitePageKey } from '@halden-studio/shared-types';

export type PreviewSectionKey =
  | 'hero'
  | 'trustSignals'
  | 'stats'
  | 'about'
  | 'services'
  | 'pricing'
  | 'seasonal'
  | 'gallery'
  | 'serviceAreas'
  | 'testimonials'
  | 'faq'
  | 'customBlocks'
  | 'appBlueprint'
  | 'contact'
  | 'estimate';

export type PreviewResolvedRoute =
  | {
      kind: 'page';
      path: string;
      title: string;
      sections: PreviewSectionKey[];
    }
  | {
      kind: 'service-detail';
      path: string;
      title: string;
      service: ServiceItem;
    };

const DEFAULT_LANDSCAPING_PREVIEW_SECTIONS: PreviewSectionKey[] = [
  'hero',
  'trustSignals',
  'services',
  'seasonal',
  'gallery',
  'serviceAreas',
  'testimonials',
  'estimate',
];

const DEFAULT_GENERAL_PREVIEW_SECTIONS: PreviewSectionKey[] = [
  'hero',
  'trustSignals',
  'services',
  'gallery',
  'testimonials',
  'contact',
  'estimate',
];

function sectionsForPageKey(
  config: AnyClientConfig,
  key: WebsitePageKey,
  explicitSections?: string[]
): PreviewSectionKey[] {
  if (explicitSections && explicitSections.length > 0) {
    return explicitSections as PreviewSectionKey[];
  }

  const { features, sections } = config.website;
  const list: PreviewSectionKey[] = [];

  switch (key) {
    case 'home':
      if (sections.hero) list.push('hero');
      list.push('trustSignals');
      if (sections.stats && sections.stats.items.length > 0) list.push('stats');
      list.push('services');
      if (config.applicationSpec) list.push('appBlueprint');
      if (config.serviceAreas.length > 0) list.push('serviceAreas');
      if (features.enableTestimonials && config.testimonials.length > 0) {
        list.push('testimonials');
      }
      if (sections.customBlocks && sections.customBlocks.length > 0) list.push('customBlocks');
      if (features.enableLeadForm) list.push('estimate');
      break;
    case 'about':
      list.push('about', 'trustSignals');
      if (config.serviceAreas.length > 0) list.push('serviceAreas');
      if (features.enableLeadForm) list.push('estimate');
      break;
    case 'services':
      list.push('services');
      if (isLandscapingIndustryConfig(config)) list.push('seasonal');
      if (sections.pricing && sections.pricing.tiers.length > 0) list.push('pricing');
      if (features.enableLeadForm) list.push('estimate');
      break;
    case 'pricing':
      if (sections.pricing && sections.pricing.tiers.length > 0) list.push('pricing');
      else list.push('services');
      if (sections.faq && sections.faq.items.length > 0) list.push('faq');
      if (features.enableLeadForm) list.push('estimate');
      break;
    case 'projects':
      if (features.enableGallery) list.push('gallery');
      if (features.enableLeadForm) list.push('estimate');
      break;
    case 'reviews':
      if (features.enableTestimonials) list.push('testimonials');
      if (features.enableLeadForm) list.push('estimate');
      break;
    case 'faq':
      if (sections.faq && sections.faq.items.length > 0) list.push('faq');
      list.push('contact');
      break;
    case 'app':
      if (config.applicationSpec) list.push('appBlueprint');
      if (features.enableLeadForm) list.push('estimate');
      break;
    case 'contact':
      list.push('contact');
      if (config.serviceAreas.length > 0) list.push('serviceAreas');
      break;
    case 'estimate':
      list.push(features.enableLeadForm ? 'estimate' : 'contact');
      break;
    default:
      if (sections.customBlocks && sections.customBlocks.length > 0) list.push('customBlocks');
      list.push('services');
      list.push(features.enableLeadForm ? 'estimate' : 'contact');
      break;
  }
  return list;
}

export function resolvePreviewRoute(
  config: AnyClientConfig,
  slugSegments: string[]
): PreviewResolvedRoute | null {
  const targetPath = slugSegments.length === 0 ? '/' : `/${slugSegments.join('/')}`;
  const isMulti = config.website.structure?.mode === 'multi-page';

  if (!isMulti) {
    if (targetPath !== '/') return null;
    const configured = config.website.sections.enabledSections;
    const fallback = isLandscapingIndustryConfig(config)
      ? DEFAULT_LANDSCAPING_PREVIEW_SECTIONS
      : DEFAULT_GENERAL_PREVIEW_SECTIONS;
    const sections =
      configured.length > 0
        ? (configured as PreviewSectionKey[])
        : fallback;
    return {
      kind: 'page',
      path: '/',
      title: config.seo.defaultTitle,
      sections,
    };
  }

  const structure = config.website.structure!;
  const matchedPage = structure.pages.find(
    (page) => page.enabled && page.path === targetPath
  );
  if (matchedPage) {
    return {
      kind: 'page',
      path: matchedPage.path,
      title: matchedPage.title,
      sections: sectionsForPageKey(config, matchedPage.key, matchedPage.sections),
    };
  }

  const servicesPage = structure.pages.find(
    (page) => page.enabled && page.key === 'services'
  );
  const servicesBase = servicesPage?.path && servicesPage.path !== '/' ? servicesPage.path.replace(/^\/+/, '') : 'services';

  if (
    slugSegments.length === 2 &&
    slugSegments[0] === servicesBase &&
    structure.generateServiceDetailPages !== false
  ) {
    const service = config.services.find((s) => s.id === slugSegments[1]);
    if (service) {
      return {
        kind: 'service-detail',
        path: `/${servicesBase}/${service.id}`,
        title: service.title,
        service,
      };
    }
  }

  return null;
}

export function rewriteHrefForPreview(clientId: string, href: string): string {
  const base = `/preview/${clientId}`;
  if (href.startsWith('#')) {
    return `${base}${href}`;
  }
  if (href === '/') {
    return base;
  }
  if (href.startsWith('/') && !href.startsWith('//')) {
    return `${base}${href}`;
  }
  return href;
}

export function rewriteAssetSrcForPreview(clientId: string, src: string): string {
  const trimmed = src.trim();
  if (!trimmed.startsWith('/images/')) {
    return trimmed;
  }
  const rest = trimmed.slice('/images/'.length);
  if (rest.startsWith(`${clientId}/`)) {
    return `/api/assets/${rest}`;
  }
  return `/api/assets/${clientId}/${rest}`;
}

export function rewriteNavigationForPreview(
  clientId: string,
  navigation: { items: NavigationItem[]; primaryCta?: { label: string; href: string; external?: boolean } }
) {
  return {
    items: navigation.items.map((item) => ({
      ...item,
      href: rewriteHrefForPreview(clientId, item.href),
      children: item.children?.map((child) => ({
        ...child,
        href: rewriteHrefForPreview(clientId, child.href),
      })),
    })),
    primaryCta: navigation.primaryCta
      ? {
          ...navigation.primaryCta,
          href: rewriteHrefForPreview(clientId, navigation.primaryCta.href),
        }
      : undefined,
  };
}
