import type {
  ServiceItem,
  WebsitePageConfig,
  WebsitePageKey,
} from '@halden-studio/shared-types';
import {
  resolveEnabledSections,
  type LandscapingSectionType,
} from '../components/sections/SectionRenderer';
import type { SupportedClientConfig } from './client-config';

export type ResolvedSiteRoute =
  | {
      kind: 'page';
      path: string;
      slugSegments: string[];
      page: WebsitePageConfig;
      sections: LandscapingSectionType[];
    }
  | {
      kind: 'service-detail';
      path: string;
      slugSegments: string[];
      service: ServiceItem;
      title: string;
      description: string;
    };

export function isMultiPageWebsite(config: SupportedClientConfig): boolean {
  return config.website.structure?.mode === 'multi-page';
}

function normalizeRoutePath(routePath: string): string {
  const trimmed = routePath.trim();
  if (!trimmed || trimmed === '/') {
    return '/';
  }
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.replace(/\/+$/, '');
}

function splitPathToSegments(routePath: string): string[] {
  const normalized = normalizeRoutePath(routePath);
  if (normalized === '/') {
    return [];
  }
  return normalized.slice(1).split('/').filter(Boolean);
}

export function resolveSectionsForPageKey(
  config: SupportedClientConfig,
  pageKey: WebsitePageKey
): LandscapingSectionType[] {
  const { features, sections } = config.website;
  const candidate: LandscapingSectionType[] = [];

  switch (pageKey) {
    case 'home': {
      if (sections.hero) candidate.push('hero');
      candidate.push('trustSignals', 'services', 'serviceAreas');
      if (features.enableTestimonials && config.testimonials.length > 0) {
        candidate.push('testimonials');
      }
      if (features.enableLeadForm) {
        candidate.push('estimate');
      }
      break;
    }
    case 'about': {
      candidate.push('about', 'trustSignals', 'serviceAreas');
      if (features.enableLeadForm) {
        candidate.push('estimate');
      }
      break;
    }
    case 'services': {
      candidate.push('services', 'seasonal');
      if (features.enableLeadForm) {
        candidate.push('estimate');
      }
      break;
    }
    case 'projects': {
      if (features.enableGallery) {
        candidate.push('gallery');
      }
      if (features.enableLeadForm) {
        candidate.push('estimate');
      }
      break;
    }
    case 'reviews': {
      if (features.enableTestimonials) {
        candidate.push('testimonials');
      }
      if (features.enableLeadForm) {
        candidate.push('estimate');
      }
      break;
    }
    case 'contact': {
      candidate.push('contact', 'serviceAreas');
      break;
    }
    case 'estimate': {
      if (features.enableLeadForm) {
        candidate.push('estimate');
      } else {
        candidate.push('contact');
      }
      break;
    }
  }

  return candidate;
}

export function resolveConfiguredSiteRoutes(
  config: SupportedClientConfig
): ResolvedSiteRoute[] {
  if (!isMultiPageWebsite(config)) {
    return [
      {
        kind: 'page',
        path: '/',
        slugSegments: [],
        page: {
          key: 'home',
          path: '/',
          navLabel: 'Home',
          title: config.seo.defaultTitle,
          description: config.seo.defaultDescription,
          enabled: true,
        },
        sections: resolveEnabledSections(config),
      },
    ];
  }

  const structure = config.website.structure!;
  const routes: ResolvedSiteRoute[] = [];
  let servicesBasePath = '/services';

  for (const page of structure.pages) {
    if (!page.enabled) {
      continue;
    }
    if (page.key === 'projects' && !config.website.features.enableGallery) {
      continue;
    }
    if (page.key === 'reviews' && !config.website.features.enableTestimonials) {
      continue;
    }

    const normalizedPath = normalizeRoutePath(page.path);
    if (page.key === 'services') {
      servicesBasePath = normalizedPath === '/' ? '/services' : normalizedPath;
    }

    routes.push({
      kind: 'page',
      path: normalizedPath,
      slugSegments: splitPathToSegments(normalizedPath),
      page: { ...page, path: normalizedPath },
      sections: resolveSectionsForPageKey(config, page.key),
    });
  }

  const servicesEnabled = routes.some(
    (route) => route.kind === 'page' && route.page.key === 'services'
  );
  if (servicesEnabled && structure.generateServiceDetailPages !== false) {
    for (const service of config.services) {
      const detailPath = `${servicesBasePath}/${service.id}`;
      routes.push({
        kind: 'service-detail',
        path: detailPath,
        slugSegments: splitPathToSegments(detailPath),
        service,
        title: service.title,
        description: service.shortDescription,
      });
    }
  }

  return routes;
}

export function resolveSiteRouteBySlug(
  config: SupportedClientConfig,
  slugSegments: string[]
): ResolvedSiteRoute | null {
  const targetPath =
    slugSegments.length === 0 ? '/' : `/${slugSegments.join('/')}`;
  const routes = resolveConfiguredSiteRoutes(config);
  return routes.find((route) => route.path === targetPath) ?? null;
}

export function resolveMultiPageStaticParams(
  config: SupportedClientConfig
): Array<{ slug: string[] }> {
  return resolveConfiguredSiteRoutes(config).map((route) => ({
    slug: route.slugSegments,
  }));
}
