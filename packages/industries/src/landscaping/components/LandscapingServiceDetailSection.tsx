import {
  Container,
  Heading,
  Link,
  Section,
} from '@halden-studio/core';
import type { ServiceArea, ServiceItem } from '@halden-studio/shared-types';

export interface LandscapingServiceDetailSectionProps {
  service: ServiceItem;
  otherServices: ServiceItem[];
  serviceAreas: ServiceArea[];
  servicesIndexHref?: string;
  estimateHref?: string;
  serviceBasePath?: string;
  className?: string;
}

export function LandscapingServiceDetailSection({
  service,
  otherServices,
  serviceAreas,
  servicesIndexHref = '/services',
  estimateHref = '/estimate',
  serviceBasePath = '/services',
  className,
}: LandscapingServiceDetailSectionProps) {
  const description = service.fullDescription?.trim() || service.shortDescription;

  return (
    <Section id={`service-${service.id}`} spacing="md" surface="default" className={className}>
      <Container size="wide">
        <div className="mb-6 flex items-center gap-2 text-xs text-brand-muted">
          <Link href={servicesIndexHref} variant="muted">
            Services
          </Link>
          <span aria-hidden="true">/</span>
          <span>{service.title}</span>
        </div>

        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3 text-xs text-brand-muted">
              {service.category ? <span>{service.category}</span> : null}
              {service.category && service.priceSummary ? (
                <span aria-hidden="true">·</span>
              ) : null}
              {service.priceSummary ? <span>{service.priceSummary}</span> : null}
            </div>

            <Heading as="h1" size="xl" className="mt-2">
              {service.title}
            </Heading>

            <p className="mt-4 whitespace-pre-line text-base leading-[var(--hs-leading-relaxed)] text-brand-text">
              {description}
            </p>

            {service.highlights && service.highlights.length > 0 ? (
              <div className="mt-7 rounded-surface border border-brand-border bg-brand-surface p-6">
                <Heading as="h2" size="md">
                  What Is Included
                </Heading>
                <ul className="mt-4 space-y-2 text-sm text-brand-text">
                  {service.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-brand-accent"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={estimateHref} variant="button" buttonVariant="primary" buttonSize="md">
                {service.cta?.label ?? `Request ${service.title} Quote`}
              </Link>
              <Link
                href={servicesIndexHref}
                variant="button"
                buttonVariant="outline"
                buttonSize="md"
              >
                All Landscaping Services
              </Link>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            {service.image ? (
              <figure className="overflow-hidden rounded-surface border border-brand-border bg-brand-surface">
                <img
                  src={service.image.src}
                  alt={service.image.alt}
                  width={service.image.width ?? 800}
                  height={service.image.height ?? 520}
                  className="h-64 w-full object-cover"
                />
                {service.image.caption ? (
                  <figcaption className="px-4 py-2.5 text-xs text-brand-muted">
                    {service.image.caption}
                  </figcaption>
                ) : null}
              </figure>
            ) : null}

            {serviceAreas.length > 0 ? (
              <div className="rounded-surface border border-brand-border bg-brand-surface p-6">
                <Heading as="h3" size="md">
                  Available In
                </Heading>
                <p className="mt-2 text-sm text-brand-muted">
                  {serviceAreas.map((area) => area.name).join(' · ')}
                </p>
              </div>
            ) : null}

            {otherServices.length > 0 ? (
              <div className="rounded-surface border border-brand-border bg-brand-surface p-6">
                <Heading as="h3" size="md">
                  Related Services
                </Heading>
                <ul className="mt-3 space-y-2 text-sm">
                  {otherServices.slice(0, 4).map((item) => (
                    <li key={item.id}>
                      <Link href={`${serviceBasePath}/${item.id}`} variant="default">
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </Container>
    </Section>
  );
}
