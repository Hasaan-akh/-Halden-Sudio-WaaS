import type { MetadataRoute } from 'next';
import { loadClientConfig } from '@/lib/client-config';
import { buildRobotsConfig } from '@/lib/seo';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  const config = loadClientConfig();
  return buildRobotsConfig(config);
}
