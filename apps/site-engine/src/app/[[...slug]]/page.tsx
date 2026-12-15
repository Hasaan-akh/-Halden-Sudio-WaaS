import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  SectionRenderer,
  ServiceDetailPageRenderer,
} from '@/components/sections/SectionRenderer';
import { loadClientConfig } from '@/lib/client-config';
import {
  isMultiPageWebsite,
  resolveMultiPageStaticParams,
  resolveSiteRouteBySlug,
} from '@/lib/pages';
import {
  buildLocalBusinessJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from '@/lib/seo';

export const dynamicParams = false;

export function generateStaticParams(): Array<{ slug?: string[] }> {
  const config = loadClientConfig();
  return resolveMultiPageStaticParams(config);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const { slug = [] } = await params;
  const config = loadClientConfig();
  if (!isMultiPageWebsite(config) && slug.length === 0) {
    return {};
  }

  const route = resolveSiteRouteBySlug(config, slug);
  if (!route) {
    return {};
  }

  if (route.kind === 'service-detail') {
    return buildPageMetadata(config, {
      path: route.path,
      title: route.title,
      description: route.description,
    });
  }

  return buildPageMetadata(config, {
    path: route.path,
    title: route.page.title,
    description: route.page.description,
  });
}

export default async function ClientSiteRoute({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug = [] } = await params;
  const config = loadClientConfig();
  const route = resolveSiteRouteBySlug(config, slug);
  if (!route) {
    notFound();
  }

  const isHome = route.path === '/';
  const jsonLd = isHome ? buildLocalBusinessJsonLd(config) : null;

  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
      ) : null}
      {route.kind === 'service-detail' ? (
        <ServiceDetailPageRenderer config={config} service={route.service} />
      ) : (
        <SectionRenderer config={config} sections={route.sections} />
      )}
    </>
  );
}
