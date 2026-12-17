import type { Metadata, MetadataRoute } from 'next';
import {
  isLandscapingIndustryConfig,
  resolveLandscapingSeoTitle,
} from '@halden-studio/industries';
import type { SupportedClientConfig } from './client-config';
import { isMultiPageWebsite, resolveConfiguredSiteRoutes } from './pages';

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

function toAbsoluteUrl(baseUrl: string, assetPath: string): string {
  if (assetPath.startsWith('https://') || assetPath.startsWith('http://')) {
    return assetPath;
  }
  const cleanBase = normalizeBaseUrl(baseUrl);
  const cleanPath = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${cleanBase}${cleanPath}`;
}

export function buildSiteMetadata(config: SupportedClientConfig): Metadata {
  const { seo, business, website } = config;
  const baseUrl = normalizeBaseUrl(seo.canonicalBaseUrl);
  const resolvedTitle = resolveLandscapingSeoTitle(undefined, seo);
  const ogImage = seo.openGraphImage ?? business.logo;
  const ogImages = ogImage
    ? [
        {
          url: toAbsoluteUrl(baseUrl, ogImage.src),
          alt: ogImage.alt,
          width: ogImage.width,
          height: ogImage.height,
        },
      ]
    : undefined;

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: resolvedTitle,
      template: seo.titleTemplate ?? `%s | ${business.displayName}`,
    },
    description: seo.defaultDescription,
    keywords: seo.keywords,
    alternates: {
      canonical: '/',
    },
    robots: {
      index: seo.robots.index,
      follow: seo.robots.follow,
    },
    openGraph: {
      type: 'website',
      locale: website.locale.replace('-', '_'),
      url: baseUrl,
      siteName: business.displayName,
      title: resolvedTitle,
      description: seo.defaultDescription,
      images: ogImages,
    },
    twitter: {
      card: seo.openGraphImage ? 'summary_large_image' : 'summary',
      title: resolvedTitle,
      description: seo.defaultDescription,
      images: ogImages?.map((img) => img.url),
    },
  };
}

export function buildPageMetadata(
  config: SupportedClientConfig,
  options: {
    path: string;
    title?: string;
    description?: string;
  }
): Metadata {
  const { seo, business, website } = config;
  const baseUrl = normalizeBaseUrl(seo.canonicalBaseUrl);
  const canonicalPath = options.path === '/' ? '/' : options.path;
  const absoluteUrl =
    canonicalPath === '/' ? baseUrl : `${baseUrl}${canonicalPath}`;
  const resolvedTitle = resolveLandscapingSeoTitle(options.title, seo);
  const description = options.description?.trim() || seo.defaultDescription;
  const ogImage = seo.openGraphImage ?? business.logo;
  const ogImages = ogImage
    ? [
        {
          url: toAbsoluteUrl(baseUrl, ogImage.src),
          alt: ogImage.alt,
          width: ogImage.width,
          height: ogImage.height,
        },
      ]
    : undefined;

  return {
    title: options.title ? { absolute: resolvedTitle } : resolvedTitle,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'website',
      locale: website.locale.replace('-', '_'),
      url: absoluteUrl,
      siteName: business.displayName,
      title: resolvedTitle,
      description,
      images: ogImages,
    },
    twitter: {
      card: seo.openGraphImage ? 'summary_large_image' : 'summary',
      title: resolvedTitle,
      description,
      images: ogImages?.map((img) => img.url),
    },
  };
}

export function buildSitemapEntries(
  config: SupportedClientConfig
): MetadataRoute.Sitemap {
  const baseUrl = normalizeBaseUrl(config.seo.canonicalBaseUrl);

  if (isMultiPageWebsite(config)) {
    const routes = resolveConfiguredSiteRoutes(config);
    const seen = new Set<string>();
    const entries: MetadataRoute.Sitemap = [];

    for (const route of routes) {
      if (seen.has(route.path)) {
        continue;
      }
      seen.add(route.path);
      entries.push({
        url: route.path === '/' ? baseUrl : `${baseUrl}${route.path}`,
        changeFrequency: route.path === '/' ? 'weekly' : 'monthly',
        priority: route.path === '/' ? 1 : route.kind === 'service-detail' ? 0.7 : 0.8,
      });
    }

    return entries;
  }

  const seenPaths = new Set<string>(['/']);

  for (const item of config.website.navigation.items) {
    if (item.href.startsWith('/') && !item.href.startsWith('//')) {
      const normalizedPath = item.href.split('#')[0] || '/';
      seenPaths.add(normalizedPath);
    }
  }

  return Array.from(seenPaths).map((routePath) => ({
    url: routePath === '/' ? baseUrl : `${baseUrl}${routePath}`,
    changeFrequency: routePath === '/' ? 'weekly' : 'monthly',
    priority: routePath === '/' ? 1 : 0.8,
  }));
}

export function buildRobotsConfig(
  config: SupportedClientConfig
): MetadataRoute.Robots {
  const baseUrl = normalizeBaseUrl(config.seo.canonicalBaseUrl);

  if (!config.seo.robots.index) {
    return {
      rules: {
        userAgent: '*',
        disallow: '/',
      },
    };
  }

  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

const SCHEMA_ORG_DAYS: Record<string, string> = {
  monday: 'https://schema.org/Monday',
  tuesday: 'https://schema.org/Tuesday',
  wednesday: 'https://schema.org/Wednesday',
  thursday: 'https://schema.org/Thursday',
  friday: 'https://schema.org/Friday',
  saturday: 'https://schema.org/Saturday',
  sunday: 'https://schema.org/Sunday',
};

export function buildLocalBusinessJsonLd(
  config: SupportedClientConfig
): Record<string, unknown> {
  const { business, contact, seo, serviceAreas, services, website } = config;
  const isLandscaping = isLandscapingIndustryConfig(config);
  const catalogName = isLandscaping
    ? config.industryConfig.services.sectionTitle
    : website.sections.offeringsConfig?.sectionTitle ?? 'Services & Offerings';
  const baseUrl = normalizeBaseUrl(seo.canonicalBaseUrl);
  const primaryImage = seo.openGraphImage ?? business.logo;

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': seo.schemaOrgType || 'LocalBusiness',
    '@id': `${baseUrl}#business`,
    name: business.displayName,
    legalName: business.legalName,
    description: seo.defaultDescription,
    url: baseUrl,
    telephone: contact.phone,
    email: contact.email,
    areaServed: serviceAreas.map((area) => ({
      '@type': 'AdministrativeArea',
      name: area.stateOrRegion ? `${area.name}, ${area.stateOrRegion}` : area.name,
    })),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: catalogName,
      itemListElement: services.map((service) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: service.title,
          description: service.shortDescription,
        },
      })),
    },
  };

  if (business.establishedYear) {
    jsonLd.foundingDate = String(business.establishedYear);
  }

  if (primaryImage) {
    jsonLd.image = toAbsoluteUrl(baseUrl, primaryImage.src);
  }

  if (business.logo) {
    jsonLd.logo = toAbsoluteUrl(baseUrl, business.logo.src);
  }

  if (contact.address) {
    jsonLd.address = {
      '@type': 'PostalAddress',
      streetAddress: contact.address.street,
      addressLocality: contact.address.city,
      addressRegion: contact.address.state,
      postalCode: contact.address.postalCode,
      addressCountry: contact.address.country,
    };
  }

  const openHours = contact.hours.filter((entry) => !entry.closed && entry.open && entry.close);
  if (openHours.length > 0) {
    jsonLd.openingHoursSpecification = openHours.map((entry) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: SCHEMA_ORG_DAYS[entry.day] ?? entry.day,
      opens: entry.open,
      closes: entry.close,
    }));
  }

  if (contact.socialLinks && contact.socialLinks.length > 0) {
    jsonLd.sameAs = contact.socialLinks.map((social) => social.url);
  }

  if (isLandscaping && config.industryConfig.testimonials.aggregateRating) {
    jsonLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: config.industryConfig.testimonials.aggregateRating.averageRating,
      reviewCount: config.industryConfig.testimonials.aggregateRating.reviewCount,
    };
  }

  return jsonLd;
}

export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
