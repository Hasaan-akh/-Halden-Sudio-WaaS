import type { MetadataRoute } from 'next';
import { loadClientConfig } from '@/lib/client-config';
import { buildSitemapEntries } from '@/lib/seo';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const config = loadClientConfig();
  return buildSitemapEntries(config);
}
