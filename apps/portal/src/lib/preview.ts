import type { LandscapingClientConfig } from '@halden-studio/industries';
import type { NavigationItem, ServiceItem, WebsitePageKey } from '@halden-studio/shared-types';

export type PreviewSectionKey =
  | 'hero'
  | 'trustSignals'
  | 'about'
  | 'services'
  | 'seasonal'
  | 'gallery'
  | 'serviceAreas'
  | 'testimonials'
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

const DEFAULT_SINGLE_PAGE_SECTIONS: PreviewSectionKey[] = [
  'hero',
  'trustSignals',
  'services',
  'seasonal',
  'gallery',
  'serviceAreas',
  'testimonials',
  'estimate',
];

function sectionsForPageKey(
  config: LandscapingClientConfig,
  key: WebsitePageKey
): PreviewSectionKey[] {
  const { features, sections } = config.website;
  const list: PreviewSectionKey[] = [];

  switch (key) {
    case 'home':
      if (sections.hero) list.push('hero');
      list.push('trustSignals', 'services', 'serviceAreas');
      if (features.enableTestimonials && config.testimonials.length > 0) {
        list.push('testimonials');
      }
      if (features.enableLeadForm) list.push('estimate');
      break;
    case 'about':
      list.push('about', 'trustSignals', 'serviceAreas');
      if (features.enableLeadForm) list.push('estimate');
      break;
    case 'services':
      list.push('services', 'seasonal');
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
    case 'contact':
      list.push('contact', 'serviceAreas');
      break;
    case 'estimate':
      list.push(features.enableLeadForm ? 'estimate' : 'contact');
      break;
  }
  return list;
}

export function resolvePreviewRoute(
  config: LandscapingClientConfig,
  slugSegments: string[]
): PreviewResolvedRoute | null {
  const targetPath = slugSegments.length === 0 ? '/' : `/${slugSegments.join('/')}`;
  const isMulti = config.website.structure?.mode === 'multi-page';

  if (!isMulti) {
    if (targetPath !== '/') return null;
    const configured = config.website.sections.enabledSections;
    const sections =
      configured.length > 0
        ? (configured as PreviewSectionKey[])
        : DEFAULT_SINGLE_PAGE_SECTIONS;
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
      sections: sectionsForPageKey(config, matchedPage.key),
    };
  }

  if (
    slugSegments.length === 2 &&
    slugSegments[0] === 'services' &&
    structure.generateServiceDetailPages !== false
  ) {
    const service = config.services.find((s) => s.id === slugSegments[1]);
    if (service) {
      return {
        kind: 'service-detail',
        path: `/services/${service.id}`,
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
