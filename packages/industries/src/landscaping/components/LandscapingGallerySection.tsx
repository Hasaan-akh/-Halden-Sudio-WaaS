import { Container, Heading, Section } from '@halden-studio/core';
import type { GalleryAsset } from '@halden-studio/shared-types';
import type { LandscapingGalleryConfig } from '../schema.js';

export interface LandscapingGallerySectionProps {
  id?: string;
  gallery: GalleryAsset[];
  config: LandscapingGalleryConfig;
  className?: string;
}

export function LandscapingGallerySection({
  id = 'gallery',
  gallery,
  config,
  className,
}: LandscapingGallerySectionProps) {
  if (gallery.length === 0 && config.projectSpotlights.length === 0) {
    return null;
  }

  return (
    <Section id={id} spacing="md" surface="surface" className={className}>
      <Container size="wide">
        <div className="max-w-2xl">
          <Heading as="h2" size="xl">
            {config.sectionTitle}
          </Heading>
          <p className="mt-3 text-base leading-[var(--hs-leading-normal)] text-brand-muted">
            {config.sectionSubtitle}
          </p>
        </div>

        {gallery.length > 0 ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {gallery.map((item) => {
              const showBeforeAfter =
                config.enableBeforeAfterComparison && Boolean(item.beforeImage);

              return (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-surface border border-brand-border bg-brand-background shadow-token-sm"
                >
                  <div className={showBeforeAfter ? 'grid grid-cols-2 gap-px bg-brand-border' : ''}>
                    {showBeforeAfter && item.beforeImage ? (
                      <figure className="relative bg-brand-surface">
                        <img
                          src={item.beforeImage.src}
                          alt={item.beforeImage.alt}
                          width={item.beforeImage.width}
                          height={item.beforeImage.height}
                          className="h-52 w-full object-cover"
                        />
                        <figcaption className="border-t border-brand-border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-brand-muted">
                          Before
                        </figcaption>
                      </figure>
                    ) : null}

                    <figure className="relative bg-brand-surface">
                      <img
                        src={item.image.src}
                        alt={item.image.alt}
                        width={item.image.width}
                        height={item.image.height}
                        className="h-52 w-full object-cover"
                      />
                      {showBeforeAfter ? (
                        <figcaption className="border-t border-brand-border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-brand-accent">
                          After
                        </figcaption>
                      ) : null}
                    </figure>
                  </div>

                  {(item.title || item.description || item.category) ? (
                    <div className="p-5">
                      {item.category ? (
                        <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
                          {item.category}
                        </p>
                      ) : null}
                      {item.title ? (
                        <Heading as="h3" size="md" className="mt-1">
                          {item.title}
                        </Heading>
                      ) : null}
                      {item.description ? (
                        <p className="mt-2 text-sm text-brand-muted">{item.description}</p>
                      ) : null}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        ) : null}

        {config.projectSpotlights.length > 0 ? (
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {config.projectSpotlights.map((spotlight) => (
              <article
                key={spotlight.id}
                className="rounded-surface border border-brand-border bg-brand-background p-5 shadow-token-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Heading as="h3" size="md">
                    {spotlight.title}
                  </Heading>
                  <span className="text-xs font-medium text-brand-muted">
                    {spotlight.locationLabel}
                  </span>
                </div>
                <p className="mt-2 text-sm text-brand-muted">{spotlight.scopeSummary}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  {spotlight.completionTimeframe ? (
                    <span className="rounded-control bg-brand-surface px-2.5 py-1 text-brand-text">
                      Timeline: {spotlight.completionTimeframe}
                    </span>
                  ) : null}
                  {spotlight.materialsUsed.map((material) => (
                    <span
                      key={material}
                      className="rounded-control border border-brand-border px-2.5 py-1 text-brand-muted"
                    >
                      {material}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </Container>
    </Section>
  );
}
