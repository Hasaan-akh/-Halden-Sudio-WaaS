import { SectionRenderer } from '@/components/sections/SectionRenderer';
import { loadClientConfig } from '@/lib/client-config';
import { buildLocalBusinessJsonLd, serializeJsonLd } from '@/lib/seo';

export default function HomePage() {
  const config = loadClientConfig();
  const jsonLd = buildLocalBusinessJsonLd(config);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <SectionRenderer config={config} />
    </>
  );
}
