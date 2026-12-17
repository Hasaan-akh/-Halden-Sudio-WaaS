import {
  Container,
  Heading,
  Link,
  Section,
  cn,
} from '@halden-studio/core';
import type {
  AboutSectionConfig,
  ActionLink,
  BusinessInfo,
  ImageAsset,
  OfferingsSectionDisplayConfig,
  PricingSectionConfig,
  ServiceArea,
  ServiceItem,
  StatsSectionConfig,
  TrustBarSectionConfig,
} from '@halden-studio/shared-types';

export interface BusinessHeroSectionProps {
  business: Pick<
    BusinessInfo,
    'displayName' | 'tagline' | 'establishedYear' | 'licenseNumber' | 'industryLabel' | 'projectType'
  >;
  headline: string;
  subheadline: string;
  primaryCta: ActionLink;
  secondaryCta?: ActionLink;
  heroImage?: ImageAsset;
  className?: string;
}

export function BusinessHeroSection({
  business,
  headline,
  subheadline,
  primaryCta,
  secondaryCta,
  heroImage,
  className,
}: BusinessHeroSectionProps) {
  const credentials: string[] = [];
  if (business.industryLabel) credentials.push(business.industryLabel);
  if (business.projectType === 'web-application') credentials.push('Web Application Prototype');
  if (business.establishedYear) credentials.push(`Est. ${business.establishedYear}`);
  if (business.licenseNumber) credentials.push(`Ref #${business.licenseNumber}`);

  return (
    <Section spacing="lg" surface="surface" className={cn('border-b border-brand-border', className)}>
      <Container size="wide">
        <div className={cn('grid items-center gap-10', heroImage ? 'lg:grid-cols-12' : '')}>
          <div className={heroImage ? 'lg:col-span-7' : 'max-w-3xl'}>
            {business.tagline ? (
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-accent">
                {business.tagline}
              </p>
            ) : null}

            <Heading as="h1" size="display" className="mt-3">
              {headline}
            </Heading>

            <p className="mt-5 max-w-2xl text-lg leading-[var(--hs-leading-normal)] text-brand-muted">
              {subheadline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href={primaryCta.href}
                external={primaryCta.external}
                variant="button"
                buttonVariant="primary"
                buttonSize="lg"
              >
                {primaryCta.label}
              </Link>

              {secondaryCta ? (
                <Link
                  href={secondaryCta.href}
                  external={secondaryCta.external}
                  variant="button"
                  buttonVariant="outline"
                  buttonSize="lg"
                >
                  {secondaryCta.label}
                </Link>
              ) : null}
            </div>

            {credentials.length > 0 ? (
              <p className="mt-8 border-t border-brand-border pt-6 text-sm font-medium text-brand-muted">
                {credentials.join(' · ')}
              </p>
            ) : null}
          </div>

          {heroImage ? (
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-surface border border-brand-border bg-brand-background shadow-token-md">
                <img
                  src={heroImage.src}
                  alt={heroImage.alt}
                  width={heroImage.width}
                  height={heroImage.height}
                  className="h-full w-full object-cover"
                />
                {heroImage.caption ? (
                  <p className="border-t border-brand-border px-4 py-3 text-xs text-brand-muted">
                    {heroImage.caption}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </Container>
    </Section>
  );
}

export function BusinessTrustBarSection({
  config,
  className,
}: {
  config?: TrustBarSectionConfig;
  className?: string;
}) {
  if (!config || config.items.length === 0) return null;

  return (
    <Section spacing="sm" surface="default" className={cn('border-b border-brand-border', className)}>
      <Container size="wide">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {config.items.map((item) => (
            <div
              key={item.id}
              className="rounded-surface border border-brand-border bg-brand-surface px-4 py-3.5"
            >
              <p className="text-xs font-medium text-brand-muted">{item.label}</p>
              {item.value ? (
                <p className="mt-1 text-base font-semibold text-brand-text">{item.value}</p>
              ) : null}
              {item.detail ? (
                <p className="mt-0.5 text-xs text-brand-muted">{item.detail}</p>
              ) : null}
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

export function BusinessStatsSection({
  id = 'stats',
  config,
  className,
}: {
  id?: string;
  config?: StatsSectionConfig;
  className?: string;
}) {
  if (!config || config.items.length === 0) return null;

  return (
    <Section id={id} spacing="md" surface="surface" className={cn('border-b border-brand-border', className)}>
      <Container size="wide">
        {config.sectionTitle ? (
          <div className="mb-8 max-w-2xl">
            <Heading as="h2" size="xl">
              {config.sectionTitle}
            </Heading>
            {config.sectionSubtitle ? (
              <p className="mt-2 text-base text-brand-muted">{config.sectionSubtitle}</p>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {config.items.map((stat) => (
            <div
              key={stat.id}
              className="rounded-surface border border-brand-border bg-brand-background p-5"
            >
              <p className="text-3xl font-bold tracking-tight text-brand-primary tabular-nums">
                {stat.value}
              </p>
              <p className="mt-1.5 text-sm font-medium text-brand-text">{stat.label}</p>
              {stat.note ? <p className="mt-1 text-xs text-brand-muted">{stat.note}</p> : null}
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

export function BusinessAboutSection({
  id = 'about',
  about,
  businessName,
  className,
}: {
  id?: string;
  about?: AboutSectionConfig;
  businessName: string;
  className?: string;
}) {
  if (!about) return null;
  const photos = about.teamPhotos ?? [];

  return (
    <Section id={id} spacing="md" surface="surface" className={cn('border-b border-brand-border', className)}>
      <Container size="wide">
        <div className={cn('grid gap-10', photos.length > 0 ? 'lg:grid-cols-12 items-start' : '')}>
          <div className={photos.length > 0 ? 'lg:col-span-7' : 'max-w-3xl'}>
            <Heading as="h2" size="xl">
              {about.heading || `About ${businessName}`}
            </Heading>
            <p className="mt-4 whitespace-pre-line text-base leading-[var(--hs-leading-relaxed)] text-brand-muted">
              {about.story}
            </p>
            {about.highlights && about.highlights.length > 0 ? (
              <ul className="mt-6 grid gap-2.5 sm:grid-cols-2 text-sm text-brand-text">
                {about.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-brand-accent"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {photos.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5">
              {photos.map((photo, index) => (
                <div
                  key={`${photo.src}-${index}`}
                  className="overflow-hidden rounded-surface border border-brand-border bg-brand-background"
                >
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width ?? 640}
                    height={photo.height ?? 480}
                    className="h-52 w-full object-cover"
                  />
                  {photo.caption ? (
                    <p className="border-t border-brand-border px-3 py-2 text-xs text-brand-muted">
                      {photo.caption}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </Container>
    </Section>
  );
}

export function BusinessOfferingsSection({
  id = 'services',
  services,
  config,
  serviceDetailBasePath,
  className,
}: {
  id?: string;
  services: ServiceItem[];
  config?: OfferingsSectionDisplayConfig;
  serviceDetailBasePath?: string;
  className?: string;
}) {
  const sectionTitle = config?.sectionTitle ?? 'Offerings & Services';
  const sectionSubtitle =
    config?.sectionSubtitle ?? 'Tailored capabilities, products, and engagements.';
  const showPricing = config?.showPricing ?? true;
  const itemLabel = config?.itemLabel ?? 'Offering';

  return (
    <Section id={id} spacing="md" surface="default" className={className}>
      <Container size="wide">
        <div className="max-w-2xl">
          <Heading as="h2" size="xl">
            {sectionTitle}
          </Heading>
          <p className="mt-3 text-base leading-[var(--hs-leading-normal)] text-brand-muted">
            {sectionSubtitle}
          </p>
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
                  service.featured && 'ring-1 ring-brand-accent/40'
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
                    <span className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
                      {service.category ?? itemLabel}
                    </span>
                    {showPricing && service.priceSummary ? (
                      <span className="text-xs font-semibold text-brand-muted tabular-nums">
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
                        View Details &rarr;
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

export function BusinessOfferingDetailSection({
  service,
  otherServices,
  serviceAreas,
  servicesIndexHref = '/services',
  inquiryHref = '/estimate',
  serviceBasePath = '/services',
}: {
  service: ServiceItem;
  otherServices: ServiceItem[];
  serviceAreas: ServiceArea[];
  servicesIndexHref?: string;
  inquiryHref?: string;
  serviceBasePath?: string;
}) {
  return (
    <Section spacing="lg" surface="default">
      <Container size="wide">
        <nav aria-label="Breadcrumb" className="text-xs font-medium text-brand-muted">
          <Link href="/" variant="muted" className="no-underline hover:underline">
            Home
          </Link>
          <span className="mx-2">/</span>
          <Link href={servicesIndexHref} variant="muted" className="no-underline hover:underline">
            Offerings
          </Link>
          <span className="mx-2">/</span>
          <span className="text-brand-text">{service.title}</span>
        </nav>

        <div className="mt-6 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Heading as="h1" size="display">
              {service.title}
            </Heading>
            <p className="mt-4 text-lg leading-[var(--hs-leading-normal)] text-brand-muted">
              {service.fullDescription ?? service.shortDescription}
            </p>

            {service.image ? (
              <div className="mt-6 overflow-hidden rounded-surface border border-brand-border bg-brand-surface">
                <img
                  src={service.image.src}
                  alt={service.image.alt}
                  width={service.image.width ?? 1200}
                  height={service.image.height ?? 720}
                  className="h-auto w-full object-cover"
                />
              </div>
            ) : null}

            {service.highlights && service.highlights.length > 0 ? (
              <div className="mt-8 rounded-surface border border-brand-border bg-brand-surface p-6">
                <Heading as="h2" size="lg">
                  Key Scope &amp; Deliverables
                </Heading>
                <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 text-sm text-brand-text">
                  {service.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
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
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <div className="rounded-surface border border-brand-border bg-brand-surface p-6 shadow-token-sm">
              {service.priceSummary ? (
                <p className="text-sm font-semibold text-brand-accent tabular-nums">
                  {service.priceSummary}
                </p>
              ) : null}
              <Heading as="h2" size="md" className="mt-1">
                Interested in {service.title}?
              </Heading>
              <p className="mt-2 text-sm text-brand-muted">
                Reach out to confirm scope, pricing, and timeline.
              </p>
              <div className="mt-5">
                <Link
                  href={inquiryHref}
                  variant="button"
                  buttonVariant="primary"
                  buttonSize="md"
                  className="w-full"
                >
                  {service.cta?.label ?? 'Start an Inquiry'}
                </Link>
              </div>
            </div>

            {serviceAreas.length > 0 ? (
              <div className="rounded-surface border border-brand-border bg-brand-surface p-6">
                <Heading as="h3" size="sm">
                  Availability
                </Heading>
                <p className="mt-2 text-xs text-brand-muted">
                  {serviceAreas.map((area) => area.name).join(' · ')}
                </p>
              </div>
            ) : null}

            {otherServices.length > 0 ? (
              <div className="rounded-surface border border-brand-border bg-brand-surface p-6">
                <Heading as="h3" size="sm">
                  Related Offerings
                </Heading>
                <ul className="mt-3 space-y-2 text-sm">
                  {otherServices.slice(0, 5).map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`${serviceBasePath.replace(/\/+$/, '')}/${item.id}`}
                        variant="default"
                        className="no-underline hover:underline"
                      >
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </aside>
        </div>
      </Container>
    </Section>
  );
}

export function BusinessPricingSection({
  id = 'pricing',
  config,
  className,
}: {
  id?: string;
  config?: PricingSectionConfig;
  className?: string;
}) {
  if (!config || config.tiers.length === 0) return null;

  return (
    <Section id={id} spacing="md" surface="surface" className={cn('border-y border-brand-border', className)}>
      <Container size="wide">
        <div className="max-w-2xl">
          <Heading as="h2" size="xl">
            {config.sectionTitle ?? 'Packages & Pricing'}
          </Heading>
          {config.sectionSubtitle ? (
            <p className="mt-3 text-base text-brand-muted">{config.sectionSubtitle}</p>
          ) : null}
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {config.tiers.map((tier) => (
            <article
              key={tier.id}
              className={cn(
                'flex flex-col justify-between rounded-surface border bg-brand-background p-6 shadow-token-sm',
                tier.highlighted
                  ? 'border-brand-accent ring-1 ring-brand-accent'
                  : 'border-brand-border'
              )}
            >
              <div>
                <Heading as="h3" size="lg">
                  {tier.name}
                </Heading>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold text-brand-primary tabular-nums">
                    {tier.price}
                  </span>
                  {tier.billingPeriod ? (
                    <span className="text-sm text-brand-muted">{tier.billingPeriod}</span>
                  ) : null}
                </div>
                {tier.description ? (
                  <p className="mt-3 text-sm text-brand-muted">{tier.description}</p>
                ) : null}
                {tier.features.length > 0 ? (
                  <ul className="mt-5 space-y-2 border-t border-brand-border pt-4 text-sm text-brand-text">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-brand-accent"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              {tier.cta ? (
                <div className="mt-6">
                  <Link
                    href={tier.cta.href}
                    external={tier.cta.external}
                    variant="button"
                    buttonVariant={tier.highlighted ? 'primary' : 'outline'}
                    buttonSize="md"
                    className="w-full"
                  >
                    {tier.cta.label}
                  </Link>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </Container>
    </Section>
  );
}
