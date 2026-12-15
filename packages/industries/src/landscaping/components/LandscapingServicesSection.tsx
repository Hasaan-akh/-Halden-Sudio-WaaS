import {
  Container,
  Heading,
  Link,
  Section,
  cn,
} from '@halden-studio/core';
import type { ServiceItem } from '@halden-studio/shared-types';
import type { LandscapingServicesConfig } from '../schema.js';

export interface LandscapingServicesSectionProps {
  id?: string;
  services: ServiceItem[];
  config: LandscapingServicesConfig;
  serviceDetailBasePath?: string;
  className?: string;
}

const PROPERTY_TYPE_LABELS: Record<
  LandscapingServicesConfig['propertyTypes'][number],
  string
> = {
  residential: 'Residential Properties',
  commercial: 'Commercial Sites',
  hoa: 'HOA & Multi-Family',
};

export function LandscapingServicesSection({
  id = 'services',
  services,
  config,
  serviceDetailBasePath,
  className,
}: LandscapingServicesSectionProps) {
  return (
    <Section id={id} spacing="md" surface="default" className={className}>
      <Container size="wide">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <Heading as="h2" size="xl">
              {config.sectionTitle}
            </Heading>
            <p className="mt-3 text-base leading-[var(--hs-leading-normal)] text-brand-muted">
              {config.sectionSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {config.propertyTypes.map((type) => (
              <span
                key={type}
                className="rounded-control border border-brand-border bg-brand-surface px-3 py-1.5 text-xs font-medium text-brand-text"
              >
                {PROPERTY_TYPE_LABELS[type]}
              </span>
            ))}
            {config.offersRecurringMaintenance ? (
              <span className="rounded-control border border-brand-border bg-brand-surface px-3 py-1.5 text-xs font-medium text-brand-text">
                Recurring Maintenance Plans
              </span>
            ) : null}
            {config.offersDesignBuild ? (
              <span className="rounded-control border border-brand-border bg-brand-surface px-3 py-1.5 text-xs font-medium text-brand-text">
                Design &amp; Build
              </span>
            ) : null}
          </div>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => {
            const detailHref = serviceDetailBasePath
              ? `${serviceDetailBasePath.replace(/\/+$/, '')}/${service.id}`
              : undefined;

            return (
              <article
                key={service.id}
                className={cn(
                  'flex flex-col justify-between rounded-surface border border-brand-border bg-brand-surface p-6 shadow-token-sm',
                  service.featured && 'ring-1 ring-brand-accent/30'
                )}
              >
                <div>
                  {service.image ? (
                    <div className="mb-4 overflow-hidden rounded-control border border-brand-border bg-brand-background">
                      <img
                        src={service.image.src}
                        alt={service.image.alt}
                        width={service.image.width ?? 800}
                        height={service.image.height ?? 520}
                        className="h-44 w-full object-cover"
                      />
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between gap-2">
                    {service.category ? (
                      <span className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
                        {service.category}
                      </span>
                    ) : (
                      <span />
                    )}
                    {service.priceSummary ? (
                      <span className="text-xs font-medium text-brand-muted">
                        {service.priceSummary}
                      </span>
                    ) : null}
                  </div>

                  <Heading as="h3" size="lg" className="mt-2">
                    {detailHref ? (
                      <Link href={detailHref} variant="default" className="no-underline hover:underline">
                        {service.title}
                      </Link>
                    ) : (
                      service.title
                    )}
                  </Heading>

                  <p className="mt-3 text-sm leading-[var(--hs-leading-normal)] text-brand-muted">
                    {service.shortDescription}
                  </p>

                  {service.highlights && service.highlights.length > 0 ? (
                    <ul className="mt-4 space-y-1.5 border-t border-brand-border pt-4 text-sm text-brand-text">
                      {service.highlights.map((highlight) => (
                        <li key={highlight} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-brand-accent"
                          />
                          <span>{highlight}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>

                {service.cta || detailHref ? (
                  <div className="mt-6 flex flex-wrap items-center gap-3 pt-2">
                    {service.cta ? (
                      <Link
                        href={service.cta.href}
                        external={service.cta.external}
                        variant="button"
                        buttonVariant={service.featured ? 'primary' : 'outline'}
                        buttonSize="sm"
                      >
                        {service.cta.label}
                      </Link>
                    ) : null}
                    {detailHref ? (
                      <Link
                        href={detailHref}
                        variant="muted"
                        className="text-xs font-medium no-underline hover:underline"
                      >
                        Service Details &rarr;
                      </Link>
                    ) : null}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
