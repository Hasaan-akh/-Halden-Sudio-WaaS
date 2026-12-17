import type { FormEventHandler, ReactNode } from 'react';
import {
  Button,
  Container,
  Heading,
  Link,
  Section,
  cn,
} from '@halden-studio/core';
import type {
  ApplicationSpecConfig,
  AreasSectionDisplayConfig,
  BusinessInfo,
  ContactInfo,
  CustomBlockItem,
  FaqSectionConfig,
  GalleryAsset,
  GallerySectionDisplayConfig,
  InquirySectionConfig,
  ServiceArea,
  ServiceItem,
  TestimonialItem,
  TestimonialsSectionDisplayConfig,
} from '@halden-studio/shared-types';

export function BusinessGallerySection({
  id = 'gallery',
  items,
  config,
  className,
}: {
  id?: string;
  items: GalleryAsset[];
  config?: GallerySectionDisplayConfig;
  className?: string;
}) {
  if (items.length === 0) return null;

  return (
    <Section id={id} spacing="md" surface="default" className={className}>
      <Container size="wide">
        <div className="max-w-2xl">
          <Heading as="h2" size="xl">
            {config?.sectionTitle ?? 'Featured Showcase'}
          </Heading>
          {config?.sectionSubtitle ? (
            <p className="mt-3 text-base text-brand-muted">{config.sectionSubtitle}</p>
          ) : null}
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <figure
              key={item.id}
              className="overflow-hidden rounded-surface border border-brand-border bg-brand-surface shadow-token-sm"
            >
              <img
                src={item.image.src}
                alt={item.image.alt}
                width={item.image.width ?? 900}
                height={item.image.height ?? 600}
                className="h-56 w-full object-cover"
              />
              <figcaption className="p-4">
                {item.category ? (
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
                    {item.category}
                  </p>
                ) : null}
                {item.title ? (
                  <p className="mt-1 text-base font-semibold text-brand-text">{item.title}</p>
                ) : null}
                {item.description ? (
                  <p className="mt-1.5 text-sm text-brand-muted">{item.description}</p>
                ) : null}
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </Section>
  );
}

export function BusinessAreasSection({
  id = 'service-areas',
  serviceAreas,
  config,
  className,
}: {
  id?: string;
  serviceAreas: ServiceArea[];
  config?: AreasSectionDisplayConfig;
  className?: string;
}) {
  if (serviceAreas.length === 0) return null;

  return (
    <Section id={id} spacing="md" surface="surface" className={cn('border-y border-brand-border', className)}>
      <Container size="wide">
        <div className="max-w-2xl">
          <Heading as="h2" size="xl">
            {config?.sectionTitle ?? 'Locations & Markets'}
          </Heading>
          {config?.sectionSubtitle ? (
            <p className="mt-3 text-base text-brand-muted">{config.sectionSubtitle}</p>
          ) : null}
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {serviceAreas.map((area) => (
            <div
              key={area.id}
              className="rounded-surface border border-brand-border bg-brand-background p-5"
            >
              <p className="text-base font-semibold text-brand-text">
                {area.name}
                {area.stateOrRegion ? `, ${area.stateOrRegion}` : ''}
              </p>
              {area.description ? (
                <p className="mt-1.5 text-sm text-brand-muted">{area.description}</p>
              ) : null}
              {area.postalCodes && area.postalCodes.length > 0 ? (
                <p className="mt-2 text-xs text-brand-muted tabular-nums">
                  Postal / ZIP: {area.postalCodes.join(', ')}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

export function BusinessTestimonialsSection({
  id = 'testimonials',
  testimonials,
  config,
  className,
}: {
  id?: string;
  testimonials: TestimonialItem[];
  config?: TestimonialsSectionDisplayConfig;
  className?: string;
}) {
  if (testimonials.length === 0) return null;

  return (
    <Section id={id} spacing="md" surface="default" className={className}>
      <Container size="wide">
        <div className="max-w-2xl">
          <Heading as="h2" size="xl">
            {config?.sectionTitle ?? 'Client Reviews'}
          </Heading>
          {config?.sectionSubtitle ? (
            <p className="mt-3 text-base text-brand-muted">{config.sectionSubtitle}</p>
          ) : null}
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((item) => (
            <blockquote
              key={item.id}
              className="flex flex-col justify-between rounded-surface border border-brand-border bg-brand-surface p-6 shadow-token-sm"
            >
              <div>
                {item.rating ? (
                  <p className="text-xs font-semibold text-brand-accent tabular-nums">
                    {item.rating} / 5 Rating{item.source ? ` · ${item.source}` : ''}
                  </p>
                ) : null}
                <p className="mt-3 text-sm leading-[var(--hs-leading-relaxed)] text-brand-text">
                  &ldquo;{item.quote}&rdquo;
                </p>
              </div>
              <footer className="mt-5 border-t border-brand-border pt-3 text-xs text-brand-muted">
                <strong className="font-semibold text-brand-text">{item.authorName}</strong>
                {item.authorLocation ? ` · ${item.authorLocation}` : ''}
                {item.serviceTitle ? ` · ${item.serviceTitle}` : ''}
              </footer>
            </blockquote>
          ))}
        </div>
      </Container>
    </Section>
  );
}

export function BusinessFaqSection({
  id = 'faq',
  config,
  className,
}: {
  id?: string;
  config?: FaqSectionConfig;
  className?: string;
}) {
  if (!config || config.items.length === 0) return null;

  return (
    <Section id={id} spacing="md" surface="surface" className={cn('border-y border-brand-border', className)}>
      <Container size="wide">
        <div className="max-w-2xl">
          <Heading as="h2" size="xl">
            {config.sectionTitle ?? 'Frequently Asked Questions'}
          </Heading>
          {config.sectionSubtitle ? (
            <p className="mt-3 text-base text-brand-muted">{config.sectionSubtitle}</p>
          ) : null}
        </div>

        <div className="mt-8 space-y-3">
          {config.items.map((item) => (
            <details
              key={item.id}
              className="rounded-surface border border-brand-border bg-brand-background p-5"
            >
              <summary className="cursor-pointer list-none text-base font-semibold text-brand-text">
                {item.question}
              </summary>
              <p className="mt-3 text-sm leading-[var(--hs-leading-relaxed)] text-brand-muted">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </Container>
    </Section>
  );
}

export function BusinessCustomBlocksSection({
  id = 'custom-blocks',
  blocks,
  className,
}: {
  id?: string;
  blocks?: CustomBlockItem[];
  className?: string;
}) {
  if (!blocks || blocks.length === 0) return null;

  return (
    <Section id={id} spacing="md" surface="default" className={className}>
      <Container size="wide">
        <div className="space-y-8">
          {blocks.map((block) => (
            <article
              key={block.id}
              className="rounded-surface border border-brand-border bg-brand-surface p-6 shadow-token-sm sm:p-8"
            >
              <div
                className={cn(
                  'grid gap-8 items-center',
                  block.image ? 'lg:grid-cols-12' : ''
                )}
              >
                <div className={block.image ? 'lg:col-span-7' : 'max-w-3xl'}>
                  <Heading as="h2" size="xl">
                    {block.title}
                  </Heading>
                  {block.subtitle ? (
                    <p className="mt-2 text-base font-medium text-brand-accent">
                      {block.subtitle}
                    </p>
                  ) : null}
                  <p className="mt-4 whitespace-pre-line text-base leading-[var(--hs-leading-relaxed)] text-brand-muted">
                    {block.body}
                  </p>
                  {block.bulletPoints && block.bulletPoints.length > 0 ? (
                    <ul className="mt-5 grid gap-2 sm:grid-cols-2 text-sm text-brand-text">
                      {block.bulletPoints.map((point) => (
                        <li key={point} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-brand-accent"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {block.cta ? (
                    <div className="mt-6">
                      <Link
                        href={block.cta.href}
                        external={block.cta.external}
                        variant="button"
                        buttonVariant="primary"
                        buttonSize="md"
                      >
                        {block.cta.label}
                      </Link>
                    </div>
                  ) : null}
                </div>

                {block.image ? (
                  <div className="lg:col-span-5">
                    <div className="overflow-hidden rounded-surface border border-brand-border bg-brand-background">
                      <img
                        src={block.image.src}
                        alt={block.image.alt}
                        width={block.image.width ?? 800}
                        height={block.image.height ?? 560}
                        className="h-64 w-full object-cover"
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/**
 * Renders Web Application interactive UI prototype modules & explicit architectural requirements.
 * Never simulates persistent database writes or live auth when exported statically.
 */
export function BusinessAppBlueprintSection({
  id = 'app-blueprint',
  spec,
  className,
}: {
  id?: string;
  spec?: ApplicationSpecConfig;
  className?: string;
}) {
  if (!spec) return null;

  return (
    <Section id={id} spacing="md" surface="surface" className={cn('border-y border-brand-border', className)}>
      <Container size="wide">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-accent">
              Web Application Preview &amp; Architecture Blueprint
            </p>
            <Heading as="h2" size="xl" className="mt-2">
              {spec.appTitle}
            </Heading>
            <p className="mt-3 text-base text-brand-muted">{spec.appSummary}</p>
          </div>
          {spec.primaryRoles.length > 0 ? (
            <p className="text-xs font-medium text-brand-muted">
              Target Roles: <strong className="text-brand-text">{spec.primaryRoles.join(' · ')}</strong>
            </p>
          ) : null}
        </div>

        <div className="mt-6 rounded-surface border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
          <p className="font-semibold">
            Static UI Prototype Boundary — Backend, Database, Auth &amp; Email Not Provisioned
          </p>
          <p className="mt-1">
            {spec.integrationRequirements.database} {spec.integrationRequirements.authentication}
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {spec.modules.map((mod) => {
            const deps = [
              mod.requiresBackend ? 'API Backend' : null,
              mod.requiresDatabase ? 'Database' : null,
              mod.requiresAuth ? 'User Auth' : null,
              mod.requiresEmail ? 'Email Delivery' : null,
            ].filter(Boolean);

            return (
              <article
                key={mod.id}
                className="flex flex-col justify-between rounded-surface border border-brand-border bg-brand-background p-6 shadow-token-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold uppercase tracking-wider text-brand-accent">
                      {mod.routePath ?? `/${mod.id}`}
                    </span>
                    <span className="font-medium text-brand-muted">
                      {mod.implementationStatus === 'static-ui-preview'
                        ? 'Interactive UI Preview'
                        : 'Architecture Blueprint'}
                    </span>
                  </div>

                  <Heading as="h3" size="lg" className="mt-2">
                    {mod.name}
                  </Heading>
                  <p className="mt-2 text-sm text-brand-muted">{mod.description}</p>

                  {mod.previewMetrics && mod.previewMetrics.length > 0 ? (
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      {mod.previewMetrics.map((metric) => (
                        <div
                          key={metric.label}
                          className="rounded-control border border-brand-border bg-brand-surface px-3 py-2"
                        >
                          <p className="text-[11px] text-brand-muted">{metric.label}</p>
                          <p className="text-base font-bold text-brand-text tabular-nums">
                            {metric.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {mod.sampleRecords && mod.sampleRecords.length > 0 ? (
                    <ul className="mt-4 divide-y divide-brand-border rounded-control border border-brand-border bg-brand-surface text-xs">
                      {mod.sampleRecords.map((row) => (
                        <li key={row.title} className="flex items-center justify-between gap-3 px-3 py-2">
                          <div>
                            <p className="font-medium text-brand-text">{row.title}</p>
                            {row.detail ? <p className="text-brand-muted">{row.detail}</p> : null}
                          </div>
                          <span className="shrink-0 font-semibold text-brand-accent">
                            {row.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>

                <div className="mt-4 border-t border-brand-border pt-3 text-xs text-brand-muted">
                  Requires for live execution: <span className="font-medium text-brand-text">{deps.join(' · ') || 'Static only'}</span>
                </div>
              </article>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}

export function BusinessContactSection({
  id = 'contact',
  business,
  contact,
  serviceAreas,
  inquiryHref = '#estimate',
  className,
}: {
  id?: string;
  business: Pick<BusinessInfo, 'displayName' | 'licenseNumber'>;
  contact: Omit<ContactInfo, 'leadRouting'>;
  serviceAreas: ServiceArea[];
  inquiryHref?: string;
  className?: string;
}) {
  const leadHandling = contact.leadHandling;
  const whatsappDigits = leadHandling?.whatsappNumber?.replace(/\D/g, '');
  const showWhatsAppDirect =
    Boolean(whatsappDigits) &&
    (leadHandling?.mode === 'whatsapp' || leadHandling?.mode === 'both');

  return (
    <Section id={id} spacing="md" surface="default" className={className}>
      <Container size="wide">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Heading as="h2" size="xl">
              Contact {business.displayName}
            </Heading>
            <p className="mt-3 text-base leading-[var(--hs-leading-normal)] text-brand-muted">
              Connect with our team directly by phone, email, or the inquiry form.
            </p>

            <div className="mt-6 space-y-5 rounded-surface border border-brand-border bg-brand-surface p-6">
              <div>
                <p className="text-xs font-medium text-brand-muted">Phone</p>
                <Link
                  href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}
                  variant="default"
                  className="mt-1 inline-block text-lg font-semibold"
                >
                  {contact.phone}
                </Link>
              </div>

              <div>
                <p className="text-xs font-medium text-brand-muted">Email</p>
                <Link
                  href={`mailto:${contact.email}`}
                  variant="default"
                  className="mt-1 inline-block text-sm font-medium"
                >
                  {contact.email}
                </Link>
              </div>

              {contact.address ? (
                <div>
                  <p className="text-xs font-medium text-brand-muted">Location</p>
                  <p className="mt-1 text-sm text-brand-text">
                    {[
                      contact.address.street,
                      `${contact.address.city}, ${contact.address.state}${contact.address.postalCode ? ` ${contact.address.postalCode}` : ''}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              ) : null}

              {business.licenseNumber ? (
                <div>
                  <p className="text-xs font-medium text-brand-muted">Registration / License</p>
                  <p className="mt-1 text-sm text-brand-text">{business.licenseNumber}</p>
                </div>
              ) : null}

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href={inquiryHref}
                  variant="button"
                  buttonVariant="primary"
                  buttonSize="md"
                >
                  Send an Inquiry
                </Link>
                {showWhatsAppDirect && whatsappDigits ? (
                  <Link
                    href={`https://wa.me/${whatsappDigits}`}
                    external
                    variant="button"
                    buttonVariant="outline"
                    buttonSize="md"
                  >
                    Message on WhatsApp
                  </Link>
                ) : null}
              </div>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            {contact.hours.length > 0 ? (
              <div className="rounded-surface border border-brand-border bg-brand-surface p-6">
                <Heading as="h3" size="md">
                  Hours of Operation
                </Heading>
                <ul className="mt-4 divide-y divide-brand-border text-sm">
                  {contact.hours.map((entry) => (
                    <li
                      key={entry.day}
                      className="flex items-center justify-between py-2.5 capitalize"
                    >
                      <span className="font-medium text-brand-text">{entry.day}</span>
                      <span className="tabular-nums text-brand-muted">
                        {entry.closed ? 'Closed' : `${entry.open} – ${entry.close}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {serviceAreas.length > 0 ? (
              <div className="rounded-surface border border-brand-border bg-brand-surface p-6">
                <Heading as="h3" size="md">
                  Primary Markets &amp; Areas
                </Heading>
                <p className="mt-2 text-sm text-brand-muted">
                  {serviceAreas
                    .map((area) =>
                      area.stateOrRegion ? `${area.name}, ${area.stateOrRegion}` : area.name
                    )
                    .join(' · ')}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </Container>
    </Section>
  );
}

export function BusinessInquirySection({
  id = 'estimate',
  contact,
  services,
  inquiryConfig,
  formAction,
  formMethod = 'post',
  onSubmit,
  formHeaderSlot,
  formFooterSlot,
  isSubmitting = false,
  requireEmail,
  submitLabel,
  submitHelperText,
  hideForm = false,
  className,
}: {
  id?: string;
  contact: Omit<ContactInfo, 'leadRouting'>;
  services: ServiceItem[];
  inquiryConfig?: InquirySectionConfig;
  formAction?: string;
  formMethod?: 'post' | 'get';
  onSubmit?: FormEventHandler<HTMLFormElement>;
  formHeaderSlot?: ReactNode;
  formFooterSlot?: ReactNode;
  isSubmitting?: boolean;
  requireEmail?: boolean;
  submitLabel?: string;
  submitHelperText?: string;
  hideForm?: boolean;
  className?: string;
}) {
  const leadMode = contact.leadHandling?.mode ?? 'email';
  const emailIsRequired =
    requireEmail !== undefined ? requireEmail : leadMode !== 'whatsapp' && leadMode !== 'manual';
  const whatsappDigits = contact.leadHandling?.whatsappNumber?.replace(/\D/g, '');
  const showWhatsAppInfo =
    Boolean(whatsappDigits) && (leadMode === 'whatsapp' || leadMode === 'both');

  const scopeOptions =
    inquiryConfig?.scopeOptions && inquiryConfig.scopeOptions.length > 0
      ? inquiryConfig.scopeOptions
      : ['General Consultation', 'Custom Package', 'Project Quote'];

  const serviceOptions =
    services.length > 0 ? services.map((s) => s.title) : ['General Inquiry'];

  return (
    <Section id={id} spacing="lg" surface="surface" className={className}>
      <Container size="wide">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Heading as="h2" size="xl">
              {inquiryConfig?.sectionTitle ?? 'Send an Inquiry'}
            </Heading>
            <p className="mt-3 text-base leading-[var(--hs-leading-normal)] text-brand-muted">
              {inquiryConfig?.sectionSubtitle ??
                'Share what you are looking for and our team will follow up directly.'}
            </p>

            <div className="mt-6 space-y-4 rounded-surface border border-brand-border bg-brand-background p-6 shadow-token-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  Direct Phone
                </p>
                <Link
                  href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}
                  variant="default"
                  className="mt-1 inline-block text-lg font-semibold"
                >
                  {contact.phone}
                </Link>
              </div>

              {showWhatsAppInfo && whatsappDigits ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                    WhatsApp
                  </p>
                  <Link
                    href={`https://wa.me/${whatsappDigits}`}
                    external
                    variant="default"
                    className="mt-1 inline-block text-sm font-semibold"
                  >
                    {contact.leadHandling?.whatsappNumber}
                  </Link>
                </div>
              ) : null}

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  Email
                </p>
                <Link
                  href={`mailto:${contact.email}`}
                  variant="muted"
                  className="mt-1 inline-block text-sm"
                >
                  {contact.email}
                </Link>
              </div>

              {inquiryConfig?.emailCapabilityNote ? (
                <p className="border-t border-brand-border pt-3 text-xs text-brand-muted">
                  {inquiryConfig.emailCapabilityNote}
                </p>
              ) : null}
            </div>
          </div>

          <div className="lg:col-span-7">
            {hideForm ? (
              <div className="rounded-surface border border-brand-border bg-brand-background p-6 shadow-token-sm sm:p-8">
                <Heading as="h3" size="lg">
                  Direct Contact Instructions
                </Heading>
                <p className="mt-3 text-sm text-brand-muted">
                  {contact.leadHandling?.manualInstructions ??
                    `Call ${contact.phone} or email ${contact.email} directly to reach our team.`}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}
                    variant="button"
                    buttonVariant="primary"
                    buttonSize="md"
                  >
                    Call {contact.phone}
                  </Link>
                  <Link
                    href={`mailto:${contact.email}`}
                    variant="button"
                    buttonVariant="outline"
                    buttonSize="md"
                  >
                    Email {contact.email}
                  </Link>
                </div>
              </div>
            ) : (
              <form
                action={formAction}
                method={formAction ? formMethod : undefined}
                onSubmit={onSubmit}
                className="rounded-surface border border-brand-border bg-brand-background p-6 shadow-token-sm sm:p-8"
              >
                {formHeaderSlot ? <div className="mb-5">{formHeaderSlot}</div> : null}

                <div className="hidden" aria-hidden="true">
                  <label htmlFor="hs-inquiry-company-website">Company Website</label>
                  <input
                    id="hs-inquiry-company-website"
                    name="companyWebsite"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="hs-inquiry-name" className="block text-sm font-medium text-brand-text">
                      Full Name
                    </label>
                    <input
                      id="hs-inquiry-name"
                      name="name"
                      type="text"
                      required
                      autoComplete="name"
                      className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="hs-inquiry-phone" className="block text-sm font-medium text-brand-text">
                      Phone Number
                    </label>
                    <input
                      id="hs-inquiry-phone"
                      name="phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="hs-inquiry-email" className="block text-sm font-medium text-brand-text">
                      Email Address{' '}
                      {!emailIsRequired ? (
                        <span className="text-xs font-normal text-brand-muted">(Optional)</span>
                      ) : null}
                    </label>
                    <input
                      id="hs-inquiry-email"
                      name="email"
                      type="email"
                      required={emailIsRequired}
                      autoComplete="email"
                      className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="hs-inquiry-project-type"
                      className="block text-sm font-medium text-brand-text"
                    >
                      Offering / Topic
                    </label>
                    <select
                      id="hs-inquiry-project-type"
                      name="projectType"
                      required
                      className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                    >
                      {serviceOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="hs-inquiry-scope"
                      className="block text-sm font-medium text-brand-text"
                    >
                      {inquiryConfig?.scopeFieldLabel ?? 'Inquiry Scope'}
                    </label>
                    <select
                      id="hs-inquiry-scope"
                      name="propertySize"
                      className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                    >
                      {scopeOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="hs-inquiry-notes"
                      className="block text-sm font-medium text-brand-text"
                    >
                      Details &amp; Goals
                    </label>
                    <textarea
                      id="hs-inquiry-notes"
                      name="projectNotes"
                      rows={4}
                      className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                    />
                  </div>
                </div>

                {formFooterSlot ? <div className="mt-5">{formFooterSlot}</div> : null}

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={isSubmitting}
                    aria-busy={isSubmitting || undefined}
                  >
                    {isSubmitting
                      ? 'Submitting...'
                      : (submitLabel ?? inquiryConfig?.submitLabel ?? 'Send Inquiry')}
                  </Button>
                  <p className="text-xs text-brand-muted">
                    {submitHelperText ?? 'Inquiry details are formatted for your configured intake method.'}
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </Container>
    </Section>
  );
}
